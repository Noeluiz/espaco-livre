# Autenticação de proprietários

## Escolha da biblioteca

O provedor Credentials do Auth.js permite login por senha e exige a estratégia JWT. Revogar imediatamente uma sessão desse tipo exigiria um registro adicional de invalidação. Para este fluxo foi selecionado o Better Auth 1.7.30, cuja versão estável aceita Next.js 16, React 19, Drizzle 0.45 e o driver PostgreSQL 8. A biblioteca fornece verificação de senha e sessões de banco revogáveis. A validação dos dados recebidos será feita com Zod. [Auth.js Credentials](https://authjs.dev/getting-started/authentication/credentials) · [Sessões do Better Auth](https://better-auth.com/docs/concepts/session-management)

## Executar localmente

No `.env` ignorado pelo Git, configure uma origem exata em `AUTH_BASE_URL`, um segredo aleatório de pelo menos 32 bytes em Base64URL em `AUTH_SECRET` e uma senha fictícia de 12 a 128 caracteres em `AUTH_DEMO_PASSWORD`. Use uma origem loopback HTTP somente no desenvolvimento e nos testes. Em produção a configuração exige HTTPS.

```bash
npm run db:up
npm run db:migrate
npm run db:seed
npm run auth:seed
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Para o comando acima, use `AUTH_BASE_URL=http://127.0.0.1:3000`. Escolha outra porta com a mesma origem no arquivo se a 3000 estiver em uso. O login está em `/login` e o painel em `/admin`. As contas fictícias são `serra@example.test` e `vale@example.test`. Ambas usam a senha local do seed. A reexecução preserva hashes existentes. O seed de credenciais é restrito ao banco de desenvolvimento e recusa o modo de produção.

## Fluxo e autorização

O formulário e o painel inicial reutilizam os tokens e componentes da Etapa 2. Login no Figma · Painel no Figma

O navegador envia credenciais no corpo de `POST /api/auth/sign-in`. O Route Handler valida origem, tamanho e formato de entrada. O Better Auth valida a senha e grava a sessão no banco. A resposta do login propaga somente os cookies, com corpo vazio. A página navega para `/admin`, onde o servidor verifica a sessão e os espaços do proprietário.

O cookie contém um token de sessão opaco e assinado. A sessão tem duração máxima de oito horas, com as opções de renovação automática e cache em cookie desabilitadas. O logout de `POST /api/auth/sign-out` revoga a sessão no banco e limpa o cookie. O servidor consulta a sessão em toda requisição protegida. Uma conta arquivada fica sem acesso.

As consultas de `GET /api/owner/spaces/[id]` e `GET /api/owner/reservations/[id]` validam a sessão e usam o identificador de proprietário obtido dela na cláusula SQL. O código retorna HTTP 401 sem sessão e HTTP 404 para recursos ausentes, com identificador inválido ou de outro proprietário. A reserva é autorizada através do proprietário do espaço. As respostas incluem apenas os campos necessários e usam `Cache-Control: private, no-store`.

O portal é de proprietários provisionados. O fluxo público de solicitações continuará aberto a clientes sem conta. O Miro prevê recuperação de senha, que dependerá de um canal real de entrega, tokens de uso único, expiração, revogação das sessões e respostas uniformes. Mapa de telas no Miro

## Migration e validação

A migration `0002_owner_authentication.sql` acrescenta os campos de identidade exigidos pelo adaptador em `users` e cria `auth_accounts`, `auth_sessions`, `auth_verifications` e `auth_login_attempts`. A tabela de verificações é parte do schema do adaptador. A rota de recuperação não está exposta.

Use `npm run test:integration` para testar sessões, limites, credenciais e persistência. Use `npm run test:e2e:auth` para testar o portal e os endpoints em Chromium desktop e mobile. A suíte do navegador migra um banco temporário, gera credenciais próprias em memória e desativa traces e gravações para evitar o registro de segredos.
