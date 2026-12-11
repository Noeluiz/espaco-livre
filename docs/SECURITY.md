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

Mantenha as respostas privadas fora de caches compartilhados. Antes de publicar, revise a configuração do proxy, os cabeçalhos de segurança e a política CSP com o Next.js. O React escapa texto renderizado pelo portal. Conteúdo HTML fornecido pelo usuário deve receber um tratamento específico se for adicionado no futuro. Evite carregar dados de clientes ou pagamentos em rotas públicas.
