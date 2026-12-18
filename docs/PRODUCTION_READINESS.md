# Preparação para produção

## Configuração

| Variável                | Papel em produção                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Conexão PostgreSQL do runtime, com usuário de menor privilégio. Use TLS com verificação de certificado para conexões fora da máquina.       |
| `AUTH_BASE_URL`         | Origem canônica HTTPS exata, com porta quando aplicável.                                                                                    |
| `AUTH_SECRET`           | Segredo de alta entropia com pelo menos 32 bytes codificados em base64url. Provisionar em gerenciador de segredos e planejar a rotação.     |
| `SPACE_IMAGE_DIRECTORY` | Caminho absoluto de um volume persistente e dedicado ao processo de produção.                                                               |
| `PUBLIC_INDEXING`       | `1` autoriza indexação das páginas públicas em uma origem HTTPS não local. Habilite no build e no runtime quando a publicação for aprovada. |
| `PUBLIC_DEMO_MODE`      | `1` prevalece sobre a opção de indexação, bloqueia os robôs e deixa o sitemap vazio. Use no runtime de demonstração.                        |
| `PRIVACY_CONTACT_EMAIL` | Caixa de e-mail verificada e monitorada, aprovada pelo responsável. Publique-a somente quando o procedimento estiver ativo.                 |

Mantenha `AUTH_DEMO_PASSWORD`, `TEST_DATABASE_URL` e `SPACE_IMAGE_SCOPE` nas configurações de desenvolvimento ou teste. Os scripts de seed recusam execução em produção. As contas reservadas `@example.test` ficam indisponíveis em produção. Para uma futura demonstração pública, provisione uma instância com banco, volume e credenciais separados, imagens autorizadas e dados fictícios. Disponibilize o catálogo público de demonstração e considere um ambiente privado de avaliação para o painel com dados descartáveis.

Execute o build no ambiente da versão. Inicie o processo Node.js em loopback ou rede privada atrás de um proxy HTTPS e preserve a origem externa nos cabeçalhos encaminhados pelo proxy. Separe o acesso ao proxy do acesso administrativo ao banco. O laboratório desta etapa usa `npm run start` em loopback, proxy HTTPS temporário e uma base isolada. A configuração pública depende de autorização e da infraestrutura futura.

## PostgreSQL, versão e recuperação

1. Crie um banco vazio de homologação e execute todas as migrations versionadas com uma identidade exclusiva para DDL, incluindo a extensão `btree_gist`. Valide a versão do PostgreSQL e as permissões necessárias. O runtime não deve criar extensões ou alterar o schema.
2. Antes da aplicação em produção, faça backup do banco com `pg_dump --format=custom` e preserve uma cópia consistente do volume de imagens. Pause as gravações ou use um snapshot coordenado para que arquivos e linhas correspondam ao mesmo ponto de recuperação. Use armazenamento criptografado, retenção definida e controle de acesso.
3. Teste `pg_restore --exit-on-error` em um banco isolado e restaure o volume correspondente. Verifique titularidade, contagens e abertura de imagens. Registre o tempo real de restauração. Os comandos locais `db:seed` e `db:migrate` recusam o modo de produção e não substituem o procedimento operacional.
4. Aplique as migrations em uma janela compatível com suas travas e acompanhe a saúde da aplicação. Em falhas, avalie primeiro se a versão anterior é compatível com a evolução já aplicada. Decida sobre restauração coordenada com base na perda aceitável de dados e preserve a cópia da situação anterior à recuperação.

O armazenamento atual requer um filesystem durável e acessível por todas as instâncias que atendem o mesmo banco. Hospedagem efêmera ou múltiplas réplicas com discos separados exigem um adaptador compartilhado antes de receber uploads. Uma reconciliação de arquivos órfãos deve usar inventário de referências, janela de segurança e backup verificado.

`npm run test:backup` exercita o fluxo em dois bancos temporários e três diretórios de imagem fora do volume de uso. Executa `pg_dump` em formato custom e `pg_restore` em transação única, confere contagens e valida a referência restaurada e o SHA-256 do arquivo. O teste usa o serviço PostgreSQL do Compose e o `TEST_DATABASE_URL` local. O RPO e o RTO dependem do volume real de dados, do espaço disponível, da retenção, do procedimento no provedor e de ensaios periódicos. [Backup com pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html) · [Restauração com pg_restore](https://www.postgresql.org/docs/current/app-pgrestore.html)

## Operação

A validação local da Etapa 10 passou em 66 testes unitários, 56 testes de integração e 48 E2E. O build iniciado com `npm run start` passou por autenticação HTTPS, isolamento de ambientes, reserva, busca pela referência, pagamento, estorno e falha cartográfica. O navegador foi testado em 320, 390, 768, 1024, 1440 e 1920 px. [Medições e limitações](PERFORMANCE.md)

- Acompanhe taxa de erro, CPU e memória, tamanho e tempo de requisições, latência do PostgreSQL, bloqueios, ocupação do volume e falhas do proxy. Use logs estruturados com caminho normalizado, status e código do incidente. Restrinja detalhes a quem opera a aplicação.
- Proteja o painel com sessões, cabeçalhos privados e exclusão da indexação. O catálogo só é indexável após ativação em uma origem pública válida. Antes de publicar, revise `robots.txt`, links canônicos, dados de demonstração e backups.
- Valide novamente cookies em HTTPS, política CSP, e-mail e credenciais, proteção contra abuso no proxy, testes dos fluxos principais e restauração. Registre o responsável, o endereço aprovado e o procedimento de rollback.
