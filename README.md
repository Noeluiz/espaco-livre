<p align="center"><img src="public/brand/espacolivre.webp" width="540" alt="EspaçoLivre — Espaços para encontros e celebrações"></p>

# EspaçoLivre

Projeto de portfólio para encontrar espaços de eventos e gerir suas reservas. Quem organiza um evento consegue comparar local, capacidade e diária antes de enviar um pedido. O proprietário acompanha a disponibilidade e os recebimentos no mesmo painel, com histórico das decisões.

O projeto inclui uma demonstração local com dados fictícios. O desenvolvimento contou com assistência de IA para implementar, revisar, testar e documentar o sistema. As fotografias ilustrativas dos espaços foram geradas para a demonstração. [Origem dos ativos e atribuições](docs/ASSET_ATTRIBUTIONS.md)

## O que você pode fazer

- Explorar chácaras, salões e outros espaços por localização, categoria, capacidade, preço e comodidades. Consulte a galeria, os pontos aproximados no mapa e o calendário.
- Enviar uma solicitação sem conta e guardar uma referência para acompanhamento. O proprietário avalia o pedido, confirma ou cancela a reserva e pode bloquear datas.
- Administrar os próprios anúncios, imagens, reservas e ocupação. Acompanhe os indicadores, registre recebimentos e estornos manualmente e exporte extratos em CSV.

## Como funciona uma reserva

1. A pessoa escolhe as datas na página do espaço, indica o número de convidados e envia o pedido. O servidor valida disponibilidade e capacidade, calcula o preço e devolve uma referência.
2. O pedido começa pendente. O proprietário abre a reserva no painel e decide se confirma o período. Também pode bloquear datas manualmente.
3. Reservas confirmadas e bloqueios compartilham a mesma restrição de exclusão GiST do PostgreSQL. Uma transação registra a ocupação e o histórico. Se confirmações concorrentes disputarem o mesmo período, o banco preserva a ocupação válida.
4. O proprietário acompanha a reserva e pode lançar recebimentos ou estornos manualmente. A cobrança ocorre fora do aplicativo.

[Fluxo de reservas e calendário](docs/BOOKING_MANAGEMENT.md) · [Gestão financeira](docs/FINANCIAL_MANAGEMENT.md)

## Capturas da aplicação

As capturas mostram o build de produção executado localmente com espaços e registros fictícios.

| Home em desktop                                                                                              | Detalhes em celular                                                                                             |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| ![Home do EspaçoLivre com busca por cidade, foto principal e categorias](docs/screenshots/home-desktop.webp) | ![Detalhes de um espaço fictício com galeria e atalho de disponibilidade](docs/screenshots/detalhe-mobile.webp) |

[Catálogo em desktop](docs/screenshots/catalogo-desktop.webp) · [Painel do proprietário](docs/screenshots/painel-desktop.webp)

## Executar localmente

Use Node.js 24, npm 11, Git e Docker com Compose. Copie `.env.example` para `.env`, ajuste a senha local do PostgreSQL nas três entradas indicadas e mantenha a origem de autenticação igual ao endereço usado no navegador.

O Compose sobe o PostgreSQL 18 e publica a porta padrão do projeto, `55432`, apenas em loopback. `npm run db:up` aguarda o teste de saúde do serviço. As migrações criam o esquema, e os seeds preparam os dados e as duas contas fictícias.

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
npm run dev
```

Com `AUTH_BASE_URL=http://127.0.0.1:3003`, abra a [Home](http://127.0.0.1:3003), o [catálogo](http://127.0.0.1:3003/espacos), o [login](http://127.0.0.1:3003/login) ou o [design system](http://127.0.0.1:3003/design-system). As contas do seed são `serra@example.test` e `vale@example.test` e usam a senha fictícia configurada no primeiro provisionamento.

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

O servidor valida a origem das escritas e resolve a identidade do proprietário por uma sessão revogável. As consultas privadas aplicam o vínculo com o proprietário no banco. O catálogo apresenta somente espaços ativos e o ponto aproximado autorizado. [Autenticação](docs/AUTHENTICATION.md) · [Segurança](docs/SECURITY.md)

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

Na revisão final, passaram **178 cenários automatizados**. São 69 unitários, 57 de integração, 14 E2E públicos e 38 E2E autenticados. A verificação incluiu formatação, ESLint, TypeScript, build de produção e auditoria do npm. [Resultados e condições da revisão](docs/FINAL_RELEASE.md)

## Segurança, privacidade e próximos passos

As páginas legais são minutas. Para operação comercial, faltam revisão jurídica, infraestrutura, dados autorizados, volume persistente, backups operacionais e regras de atendimento e retenção. As medições são de laboratório local, com os resultados e condições registrados separadamente. [Inventário de privacidade](docs/PRIVACY.md) · [Desempenho](docs/PERFORMANCE.md) · [Preparação para publicação](docs/FINAL_RELEASE.md) · [Roadmap](docs/ROADMAP.md)

## Autoria e direitos

EspaçoLivre é um projeto de portfólio de Noé Luiz Pacheco Gonçalves. O código próprio tem direitos reservados para apresentação profissional e avaliação técnica. Os componentes de terceiros seguem suas licenças. [Autor no GitHub](https://github.com/Noeluiz) · [Direitos reservados](LICENSE) · [Ativos e avisos de terceiros](docs/ASSET_ATTRIBUTIONS.md)
