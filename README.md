# EspaçoLivre

O EspaçoLivre é uma plataforma em desenvolvimento para gerir a disponibilidade e as reservas de espaços para eventos, como chácaras, salões de festas e áreas de lazer. O projeto também integra um portfólio de desenvolvimento front-end e full stack.

A Etapa 1 entrega a estrutura do aplicativo, uma página inicial temporária e os comandos de validação. O escopo do MVP e o estado das etapas estão em [docs/ROADMAP.md](docs/ROADMAP.md).

A Etapa 2 acrescenta uma biblioteca de componentes e uma demonstração em [/design-system](http://localhost:3000/design-system) quando o servidor de desenvolvimento estiver ativo. Consulte o [guia do design system](docs/DESIGN_SYSTEM.md).

## Executar localmente

Use Node.js 24, npm 11 e Git. No diretório do projeto, execute:

```bash
npm ci --cache .npm-cache
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000). A aplicação funciona sem variáveis de ambiente na Etapa 1. O [.env.example](.env.example) indica onde documentar futuras configurações.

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

## Documentação

- [Projeto e referências](docs/PROJECT.md)
- [Arquitetura e decisões técnicas](docs/ARCHITECTURE.md)
- [Design system e catálogo de componentes](docs/DESIGN_SYSTEM.md)
- [Regras de negócio planejadas](docs/BUSINESS_RULES.md)
- [Roadmap](docs/ROADMAP.md)
- [Guia de desenvolvimento](docs/DEVELOPMENT.md)
- [Guia de estudos](docs/LEARNING.md)
- [Diretrizes para futuras implementações](AGENTS.md)
