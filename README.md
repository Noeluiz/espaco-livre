# EspaçoLivre

O EspaçoLivre é uma plataforma em desenvolvimento para gerir a disponibilidade e as reservas de espaços para eventos, como chácaras, salões de festas e áreas de lazer. O projeto também integra um portfólio de desenvolvimento front-end e full stack.

A Etapa 1 entrega a estrutura do aplicativo, uma página inicial temporária e os comandos de validação. O escopo do MVP e o estado das etapas estão em [docs/ROADMAP.md](docs/ROADMAP.md).

A Etapa 2 acrescenta uma biblioteca de componentes e uma demonstração em [/design-system](http://localhost:3000/design-system) quando o servidor de desenvolvimento estiver ativo. Consulte o [guia do design system](docs/DESIGN_SYSTEM.md).

A Etapa 3 acrescenta PostgreSQL local e persistência com Drizzle, migrations versionadas, seed fictício e testes reais de integridade. [Banco de dados local](docs/DATABASE.md) · [Modelo de dados](docs/DATA_MODEL.md)

A Etapa 4 acrescenta login e painel inicial do proprietário com sessões persistentes e consultas limitadas à conta. [Autenticação](docs/AUTHENTICATION.md) · [Segurança](docs/SECURITY.md)

A Etapa 5 acrescenta cadastro, consulta e edição de espaços, busca por nome, filtros, visibilidade, galeria de fotos e comodidades. [Gestão de espaços](docs/SPACE_MANAGEMENT.md)

A Etapa 6 acrescenta a home comercial, o catálogo público com filtros e mapa e os detalhes com galeria. [Catálogo público](docs/PUBLIC_CATALOG.md)

A Etapa 7 acrescenta o calendário com solicitação pública de reserva e a gestão de reservas e bloqueios no painel do proprietário. [Reservas e disponibilidade](docs/BOOKING_MANAGEMENT.md)

A Etapa 8 acrescenta indicadores, gestão de recebimentos e estornos manuais e exportação CSV. [Dashboard e gestão financeira](docs/FINANCIAL_MANAGEMENT.md)

## Executar localmente

Use Node.js 24, npm 11 e Git. No diretório do projeto, execute:

```bash
npm ci --cache .npm-cache
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). Para carregar os espaços do catálogo, prepare o PostgreSQL local, aplique as migrations e execute o seed. O portal do proprietário usa as variáveis do [.env.example](.env.example) e as contas fictícias provisionadas pelo guia de autenticação.

## Validar a fundação

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test:unit
npm run test:e2e:install
npm run test:e2e
npm run build
```

O Playwright instala o Chromium no diretório local de dependências e inicia seu próprio servidor na porta 3100 para executar os testes. Depois do build, use `npm run start` para iniciar a versão de produção.

Para validar o PostgreSQL, inicie o serviço com `npm run db:up` e execute `npm run test:integration`. A suíte cria e migra seu próprio banco temporário.

Para testar a navegação do portal e a gestão de espaços, execute também `npm run test:e2e:auth` com o PostgreSQL local em execução.

## Documentação

- [Projeto e referências](docs/PROJECT.md)
- [Arquitetura e decisões técnicas](docs/ARCHITECTURE.md)
- [Banco de dados local e migrations](docs/DATABASE.md)
- [Modelo de dados e diagrama](docs/DATA_MODEL.md)
- [Design system e catálogo de componentes](docs/DESIGN_SYSTEM.md)
- [Gestão de espaços e imagens](docs/SPACE_MANAGEMENT.md)
- [Catálogo público, mapa e privacidade](docs/PUBLIC_CATALOG.md)
- [Regras de negócio planejadas](docs/BUSINESS_RULES.md)
- [Roadmap](docs/ROADMAP.md)
- [Guia de desenvolvimento](docs/DEVELOPMENT.md)
- [Guia de estudos](docs/LEARNING.md)
- [Diretrizes para futuras implementações](AGENTS.md)
