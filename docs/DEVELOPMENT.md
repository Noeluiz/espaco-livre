# Desenvolvimento local

## Requisitos e instalação

Use Node.js 24, npm 11 e Git. Na raiz do projeto, instale as dependências registradas no lockfile:

```bash
npm ci --cache .npm-cache
npm run dev
```

O servidor de desenvolvimento abre a aplicação em [http://localhost:3000](http://localhost:3000). Se o PowerShell bloquear o atalho `npm.ps1`, execute os mesmos comandos com `npm.cmd`.

O arquivo `.env.example` serve como referência de configuração. Quando uma etapa exigir variáveis locais, use `.env.local` para valores reais e atualize o exemplo com nomes e valores fictícios. A convenção `NEXT_PUBLIC_` é reservada a valores que podem aparecer no navegador.

## Comandos

| Comando                    | Uso                                                                                      |
| -------------------------- | ---------------------------------------------------------------------------------------- |
| `npm run dev`              | Inicia o servidor de desenvolvimento. Aceita `-- --port 3001` para escolher outra porta. |
| `npm run lint`             | Aplica as regras de qualidade do ESLint ao código.                                       |
| `npm run typecheck`        | Gera tipos de rotas do Next.js e executa o TypeScript sem emitir JavaScript.             |
| `npm run format`           | Aplica o estilo do Prettier aos arquivos do projeto.                                     |
| `npm run format:check`     | Confere a formatação sem modificar arquivos.                                             |
| `npm run test:unit`        | Executa os testes unitários uma vez.                                                     |
| `npm run test:unit:watch`  | Reexecuta os testes unitários ao salvar alterações.                                      |
| `npm run test:e2e:install` | Instala o Chromium exigido pela versão local do Playwright.                              |
| `npm run test:e2e`         | Abre a página em Chromium com perfis desktop e mobile.                                   |
| `npm run build`            | Compila a aplicação de produção.                                                         |
| `npm run start`            | Inicia a versão compilada depois de `npm run build`.                                     |

## Testes e arquivos gerados

Execute a instalação do Chromium na primeira execução e após atualizar o Playwright ou recriar `node_modules`. O comando guarda o navegador ao lado das dependências. Em sistemas Linux que precisem de bibliotecas de sistema para o Chromium, consulte o guia do Playwright. [Instalação de navegadores do Playwright](https://playwright.dev/docs/browsers)

Deixe a porta 3100 disponível para o servidor temporário dos testes de navegação. O Playwright inicia e encerra esse servidor por conta própria. As evidências de falhas ficam em `test-results/`. O `.gitignore` cobre dependências, saídas do Next.js, caches, relatórios e arquivos locais de ambiente.

Para trabalhar no banco, use o Docker Desktop e os comandos `npm run db:up`, `npm run db:migrate` e `npm run db:seed`. O comando `npm run test:integration` utiliza o PostgreSQL local e isola os testes em uma base nova. `npm run db:psql` abre o terminal do banco de desenvolvimento. [Guia do banco local](DATABASE.md)

Para trabalhar no portal, configure a origem e o segredo do ambiente local e execute `npm run auth:seed` após as migrations e o seed de dados. `npm run test:e2e:auth` cria seu banco isolado e testa o portal nos perfis desktop e mobile. [Guia de autenticação](AUTHENTICATION.md)

Use `git status --short --branch` para revisar o estado local antes de registrar alterações. Versione `package-lock.json` junto das mudanças em dependências. Execute `npm run format:check`, lint, tipos, testes e build antes de concluir uma etapa. Para mudanças de persistência, execute também a suíte de integração.

O `.gitattributes` mantém arquivos de texto com finais de linha LF em diferentes sistemas, de acordo com a formatação do Prettier.
