# Segurança do portal

## Proteções da Etapa 4

- **Sessões** usam cookie HttpOnly e SameSite Lax. Em HTTPS o cookie também usa Secure. O servidor verifica a sessão no PostgreSQL, recusa sessões vencidas e invalida a sessão corrente no logout.
- **Senhas** são verificadas pelo Better Auth com a implementação Argon2id de `@node-rs/argon2`. O portal e o seed usam a mesma configuração, com sal individual, 19 MiB de memória, duas iterações e paralelismo 1. O servidor apresenta a mesma resposta para e-mail desconhecido e senha incorreta. [Armazenamento de senhas da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- **CSRF** é tratado pela exigência de um cabeçalho Origin igual à origem configurada nos dois POST de autenticação e pelas verificações do Better Auth. A política recusa origens ausentes ou externas nesses endpoints. Links após autenticação e logout têm destinos internos fixos.
- **Validação** usa Zod no servidor. O login aceita JSON de até 4 KiB e um conjunto fechado de campos. IDs das rotas administrativas precisam ser UUIDs, e as consultas Drizzle usam parâmetros.
- **Autorização** aplica o proprietário da sessão no mesmo filtro SQL que seleciona o recurso. A página e cada Route Handler protegido verificam a sessão. A seleção das reservas omite contato do cliente e valores. Uma futura Server Action deve usar a mesma verificação de identidade e titularidade antes de acessar dados.
- **Erros e logs** têm respostas públicas genéricas. O corpo da resposta de login não contém token. As credenciais de navegação de teste são temporárias, e a suíte desativa gravações e traces do portal.

## Limitação de tentativas

O banco mantém uma janela fixa de 60 segundos, com cinco tentativas por e-mail normalizado e 60 tentativas válidas de formato no total. Cada incremento usa um upsert atômico. Os contadores persistem entre processos que compartilham o banco. A chave por e-mail é pseudonimizada com HMAC e os registros vencidos são removidos na abertura de uma nova janela global. O serviço recebe apenas o nome da conta como entrada descritiva e não usa cabeçalhos de IP fornecidos pelo cliente.

O limite por e-mail permite que um terceiro atrase temporariamente o login de outra pessoa. O teto global pode afetar usuários legítimos durante picos. Em produção, configure limites adicionais no proxy ou serviço de borda, baseado em dados de origem verificados pelo próprio proxy, com monitoramento e resposta a abuso. Ajuste os limites com base no tráfego real e evite registrar e-mails, tokens ou senhas.

## Gestão de espaços

Os handlers de escrita conferem sessão e origem e limitam a leitura do multipart antes de analisar arquivos. O serviço valida a titularidade e a revisão ao editar, inclusive antes de vincular imagens existentes. O armazenamento usa chaves geradas no servidor. A leitura de fotos exige titularidade e entrega somente WebP recodificado, com cache privado desabilitado. [Upload, recuperação e requisitos de produção](SPACE_MANAGEMENT.md)

## Requisitos para produção

Use TLS, a origem pública canônica, segredos de alta entropia com rotação planejada e um serviço de segredos. Separe a identidade do processo da aplicação da identidade de migrations. Conceda ao processo de runtime somente as operações e tabelas exigidas pelos fluxos ativos. O usuário do container local é voltado ao desenvolvimento.

As páginas administrativas, a entrada e as APIs privadas usam `private, no-store` e `X-Robots-Tag`. A política de produção usa um nonce renovado a cada documento HTML para scripts do Next.js. Restringe frames, formulários, conexões, objetos, fontes e imagens às origens necessárias. Os estilos inline atendem ao Leaflet, posições dinâmicas do calendário e gráficos e bibliotecas de modais. A resposta também inclui HSTS, `nosniff`, proteção contra enquadramento e políticas de permissões e referenciador. [CSP no Next.js](https://nextjs.org/docs/app/guides/content-security-policy)

## Auditoria da Etapa 10

| Área                               | Resultado e tratamento                                                                                                                                                                                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Autenticação e sessões             | Cookie HttpOnly, SameSite Lax e Secure em HTTPS. A vida máxima da sessão é de oito horas. Expiração, encerramento, proprietário arquivado e titularidade são verificados no servidor. Produção recusa a variável de senha fictícia e as contas demonstrativas `@example.test`, inclusive ao resolver sessões existentes. |
| IDOR e referência pública          | As rotas privadas selecionam com o identificador da sessão e o vínculo com o espaço. A nova referência é reversível para o UUID inteiro e única na mesma extensão do UUID. O código antigo continua pesquisável. Nenhuma dessas referências concede acesso a dados privados.                                             |
| SQL, XSS, CSRF e redirecionamentos | Filtros usam parâmetros de consulta e entradas validadas pelo servidor. O React renderiza textos fornecidos pelo usuário sem HTML bruto. Endpoints de escrita exigem origem exata, e os destinos após login e logout são internos.                                                                                       |
| Abuso                              | Login e reservas continuam limitados por janelas no PostgreSQL. A exportação aceita até 12 tentativas válidas de sessão e origem por proprietário a cada minuto. A escrita de espaços aceita até 20. Quando excedido, o handler devolve 429 e `Retry-After`.                                                             |
| Upload e mídia                     | Há limite de tamanho da requisição e de cada imagem, validação por assinatura e pelo decodificador, limite de pixels, recodificação WebP e chave aleatória gerada no servidor. A mídia pública responsiva passa pela mesma verificação de espaço ativo e mídia vinculada antes de reutilizar a variante.                 |
| Dados e exportação                 | O público recebe dados do catálogo, ponto aproximado e comprovante da solicitação. Contatos e valores privados permanecem nas rotas com titularidade. O CSV permanece protegido contra interpretação de fórmulas.                                                                                                        |
| Dependências                       | A consulta ao registro npm retornou zero vulnerabilidades. A revisão também verificou os controles e executou testes de regressão, concorrência e isolamento.                                                                                                                                                            |

Os achados de gravidade moderada foram a ausência de política de scripts e cabeçalhos de defesa no build, a ativação acidental de contas fictícias no runtime, a ausência de limites em exportação e escrita de espaços e o risco de logs do driver em falhas de sessão. A colisão do código abreviado tinha impacto de identificação em buscas administrativas. A correção representa o UUID completo e mantém o escopo de autorização.

O principal risco residual é a saturação dos limites globais por abuso distribuído. Na futura infraestrutura, o proxy deve controlar origem, tamanho, tempo e taxa de requisições, inclusive leituras públicas de disponibilidade e mídia. Proteja a origem da aplicação de acesso direto. Cadastre alertas para 429, 503, latência e falhas de autenticação usando contagens e identificadores de operação. Preserve a privacidade de credenciais, contatos, pagamentos e cookies nas ferramentas de observabilidade. [OWASP Top 10](https://top10.owasp.org/2025/) · [Segurança de uploads](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)

O processo de produção grava imagens somente no caminho absoluto configurado. Use um volume dedicado, com acesso restrito ao usuário do serviço. A recuperação de operações cujo commit não pôde ser confirmado conserva os arquivos novos até conciliar as referências do banco e do volume. [Preparação para produção](PRODUCTION_READINESS.md)

## Revisão para publicação do código

O servidor local inicia em `127.0.0.1:3003`. A origem precisa coincidir com `AUTH_BASE_URL` inclusive no host e na porta. Em desenvolvimento, o HMR opera sob a política do Next.js. O formulário aguarda a hidratação e trata separadamente o status 403. As verificações do servidor continuam exercitadas pelos testes de origem, autenticação, sessão revogável, limite de tentativas e isolamento. [Diagnóstico e operação local](AUTHENTICATION.md)

A auditoria de publicação examina a árvore rastreada e os objetos alcançáveis por branches e tags. Ela procura arquivos indevidos, padrões de credenciais e correspondências com valores locais sem divulgar os valores. As URLs com senha presentes nas fixtures de configuração usam valores fictícios e destinos locais ou reservados para testes. Dumps compactados, bancos SQLite e arquivos HAR também entram nas exclusões. Os resultados e as aprovações pendentes constam do relatório de entrega. [Preparação para publicação](FINAL_RELEASE.md)
