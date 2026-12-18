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
npm run dev
```

Use `AUTH_BASE_URL=http://127.0.0.1:3003` e abra [Login](http://127.0.0.1:3003/login) ou [Painel](http://127.0.0.1:3003/admin). As contas fictícias são `serra@example.test` e `vale@example.test`. Ambas usam a senha configurada no primeiro provisionamento. A reexecução preserva hashes existentes. O seed de credenciais é restrito ao banco de desenvolvimento e recusa o modo de produção.

## Diagnóstico do login local

O comando anterior delegava a porta padrão 3000 ao Next.js. A origem do portal já era `http://127.0.0.1:3003` no ambiente local. O handler devolve 403 antes de ler a senha quando o cabeçalho `Origin` diverge dessa origem. O diagnóstico reproduziu a rejeição na porta 3000, em `localhost:3003` e com o IP de rede relatado. Iniciar a porta 3003 resolve a porta do servidor. O navegador também precisa usar `127.0.0.1` no endereço. Foi confirmado por leitura que as duas contas estavam ativas, a senha configurada correspondia aos hashes e os limites de acesso estavam livres no momento do diagnóstico.

O `POST /login 200` foi reproduzido com JavaScript desabilitado. Nessa situação, o navegador submetia o formulário à própria página antes de o React assumir o envio. O formulário agora aguarda a hidratação e informa o requisito de JavaScript quando desabilitado. O login hidratado usa `POST /api/auth/sign-in` e navega ao painel após receber o cookie.

| Sintoma                       | Verificação                                                                                                                                                      |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 403 no login                  | Abra pelo endereço exato de `AUTH_BASE_URL`. Protocolo, host e porta precisam coincidir. O endpoint também recusa parâmetros na URL da requisição.               |
| 401 no login                  | Confira o e-mail fictício e a senha do provisionamento. Alterar `AUTH_DEMO_PASSWORD` no arquivo não altera a senha de uma conta existente.                       |
| 429 no login                  | Aguarde a janela indicada por `Retry-After` antes de tentar novamente.                                                                                           |
| 503 no login                  | Confira se o PostgreSQL está saudável e se a origem e o segredo estão configurados.                                                                              |
| Redirecionamento para o login | A página administrativa exige sessão válida. A página de login redireciona quem já tem sessão para o painel.                                                     |
| HMR bloqueado                 | Use o endereço de loopback oficial. O WebSocket de desenvolvimento segue a política própria do Next.js. A validação de origem da autenticação continua separada. |

[CLI do Next.js](https://nextjs.org/docs/app/api-reference/cli/next#changing-the-default-port) · [Origens de desenvolvimento do Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins)

## Fluxo e autorização

O formulário e o painel inicial reutilizam os tokens e componentes da Etapa 2. Login no Figma · Painel no Figma

O navegador envia credenciais no corpo de `POST /api/auth/sign-in`. O Route Handler valida origem, tamanho e formato de entrada. O Better Auth valida a senha e grava a sessão no banco. A resposta do login propaga somente os cookies, com corpo vazio. A página navega para `/admin`, onde o servidor verifica a sessão e os espaços do proprietário.

O cookie contém um token de sessão opaco e assinado. A sessão tem duração máxima de oito horas, com as opções de renovação automática e cache em cookie desabilitadas. O logout de `POST /api/auth/sign-out` revoga a sessão no banco e limpa o cookie. O servidor consulta a sessão em toda requisição protegida. Uma conta arquivada fica sem acesso.

As consultas de `GET /api/owner/spaces/[id]` e `GET /api/owner/reservations/[id]` validam a sessão e usam o identificador de proprietário obtido dela na cláusula SQL. O código retorna HTTP 401 sem sessão e HTTP 404 para recursos ausentes, com identificador inválido ou de outro proprietário. A reserva é autorizada através do proprietário do espaço. As respostas incluem apenas os campos necessários e usam `Cache-Control: private, no-store`.

O portal é de proprietários provisionados. O fluxo público de solicitações continuará aberto a clientes sem conta. O Miro prevê recuperação de senha, que dependerá de um canal real de entrega, tokens de uso único, expiração, revogação das sessões e respostas uniformes. Mapa de telas no Miro

## Migration e validação

A migration `0002_owner_authentication.sql` acrescenta os campos de identidade exigidos pelo adaptador em `users` e cria `auth_accounts`, `auth_sessions`, `auth_verifications` e `auth_login_attempts`. A tabela de verificações é parte do schema do adaptador. A rota de recuperação não está exposta.

Use `npm run test:integration` para testar sessões, limites, credenciais e persistência. Use `npm run test:e2e:auth` para testar o portal e os endpoints em Chromium desktop e mobile. A suíte do navegador migra um banco temporário, gera credenciais próprias em memória e desativa traces e gravações para evitar o registro de segredos.
