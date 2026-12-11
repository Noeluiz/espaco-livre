<p align="center"><img src="public/brand/espacolivre.webp" width="540" alt="EspaçoLivre — Espaços para encontros e celebrações"></p>

# EspaçoLivre

Projeto de portfólio para encontrar espaços de eventos e gerir suas reservas. Quem organiza um evento consegue comparar local, capacidade e diária antes de enviar um pedido. O proprietário acompanha a disponibilidade e os recebimentos no mesmo painel, com histórico das decisões.

## O que você pode fazer

- Explorar chácaras, salões e outros espaços por localização, categoria, capacidade, preço e comodidades. Consulte a galeria, os pontos aproximados no mapa e o calendário.
- Enviar uma solicitação sem conta e guardar uma referência para acompanhamento. O proprietário avalia o pedido, confirma ou cancela a reserva e pode bloquear datas.
- Administrar os próprios anúncios, imagens, reservas e ocupação. Acompanhe os indicadores, registre recebimentos e estornos manualmente e exporte extratos em CSV.

## Capturas da aplicação

As capturas mostram o build de produção executado localmente com espaços e registros fictícios.

| Home em desktop                                                                                              | Detalhes em celular                                                                                             |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| ![Home do EspaçoLivre com busca por cidade, foto principal e categorias](docs/screenshots/home-desktop.webp) | ![Detalhes de um espaço fictício com galeria e atalho de disponibilidade](docs/screenshots/detalhe-mobile.webp) |

[Catálogo em desktop](docs/screenshots/catalogo-desktop.webp) · [Painel do proprietário](docs/screenshots/painel-desktop.webp)

## Executar localmente

Use Node.js 24, npm 11, Git e Docker com Compose. Copie `.env.example` para `.env`, ajuste a senha local do PostgreSQL nas três entradas indicadas e mantenha a origem de autenticação igual ao endereço usado no navegador.

```bash
npm ci
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Guarde o valor gerado em `AUTH_SECRET` no seu `.env`. Defina `AUTH_DEMO_PASSWORD` com 12 a 128 caracteres para as contas fictícias. Em seguida, inicie o banco, aplique o esquema e carregue a demonstração.

```bash
npm run db:up
npm run db:migrate
npm run db:seed
npm run auth:seed
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Com `AUTH_BASE_URL=http://127.0.0.1:3000`, abra a [Home](http://127.0.0.1:3000), o [catálogo](http://127.0.0.1:3000/espacos), o [login](http://127.0.0.1:3000/login) ou o [design system](http://127.0.0.1:3000/design-system). As contas do seed são `serra@example.test` e `vale@example.test` e usam a senha fictícia que você configurou.

| Configuração                                         | Uso                                                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `DATABASE_URL` | Serviço e conexão local.                                                                        |
| `TEST_DATABASE_URL`                                  | Conexão de manutenção local em `postgres` para criar bancos isolados durante os testes.         |
| `AUTH_BASE_URL`, `AUTH_SECRET`, `AUTH_DEMO_PASSWORD` | Origem, segredo de sessão e senha das contas de desenvolvimento.                                |
| `SPACE_IMAGE_DIRECTORY`                              | Diretório persistente, exigido na produção.                                                     |
| `PUBLIC_INDEXING`, `PUBLIC_DEMO_MODE`                | Indexação pública por opção explícita. O modo de demonstração prevalece e bloqueia a indexação. |
| `PRIVACY_CONTACT_EMAIL`, `DESIGN_SYSTEM_PREVIEW`     | Canal de privacidade aprovado e opção de prévia do design system fora de desenvolvimento.       |

[Guia do banco e migrations](docs/DATABASE.md) · [Autenticação](docs/AUTHENTICATION.md) · [Configuração de produção](docs/PRODUCTION_READINESS.md)

## Stack e arquitetura

Next.js App Router, React e TypeScript no monólito modular. Tailwind CSS e componentes acessíveis com Radix compõem a interface. Drizzle e PostgreSQL persistem os dados. Better Auth mantém sessões revogáveis, Zod valida entradas, Sharp normaliza imagens e Leaflet exibe cartografia local do Natural Earth.

```text
src/app         Páginas e contratos HTTP
src/features    Catálogo, espaços, reservas, financeiro e documentos legais
src/components  Componentes compartilhados e design system
src/server      Autenticação, configuração e persistência
drizzle         Migrações SQL versionadas
tests           Testes unitários, de integração e de navegador
```

O proprietário tem espaços, comodidades e fotos. Cada reserva associa um período a um espaço e guarda o histórico de status. Reservas confirmadas e bloqueios compartilham a proteção contra sobreposição no banco. O financeiro vincula recebimentos e estornos à reserva. [Arquitetura](docs/ARCHITECTURE.md) · [Modelo de dados](docs/DATA_MODEL.md)

## Testes e comandos

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run test:integration
npm run test:e2e:install
npm run test:e2e
npm run test:e2e:auth
npm run test:backup
npm run build
npm run start
npm audit
```

Vitest cobre as regras no módulo e no PostgreSQL real. Playwright verifica as jornadas em Chromium desktop e mobile, incluindo o isolamento entre proprietários. O ensaio de restauração usa dois bancos temporários, um arquivo de imagem fictício e o PostgreSQL do Compose. `npm run start` requer a configuração de produção descrita no guia. `npm run format` aplica a formatação, `npm run db:generate` gera migrations e `npm run db:psql` abre o cliente local. [Guia de desenvolvimento](docs/DEVELOPMENT.md) · [Guia de estudos](docs/LEARNING.md)

## Segurança, privacidade e próximos passos

O servidor verifica origem, sessão e titularidade nas operações privadas. O banco aplica a integridade das reservas, e o catálogo apresenta somente espaços ativos e a localização aproximada autorizada. O painel mantém um registro manual dos pagamentos. As páginas legais são minutas e o catálogo identifica espaços fictícios.

O projeto está preparado para demonstração local. A operação comercial depende de revisão jurídica, configuração de rede e segredos, dados reais autorizados, volume compartilhado e backups operacionais, políticas de retenção e um canal de atendimento. O plano e a escolha da licença de distribuição aguardam o responsável. [Segurança](docs/SECURITY.md) · [Inventário de privacidade](docs/PRIVACY.md) · [Preparação para publicação](docs/FINAL_RELEASE.md) · [Roadmap](docs/ROADMAP.md)
