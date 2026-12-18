# Projeto EspaçoLivre

O EspaçoLivre pretende ajudar proprietários de chácaras, salões de festas e áreas de lazer a administrar horários, solicitações de reserva, bloqueios e recebimentos. Para os clientes, o MVP prevê uma forma de consultar a disponibilidade e solicitar uma reserva sem criar conta.

O projeto também faz parte de um portfólio para oportunidades de desenvolvimento front-end e full stack júnior. O histórico de decisões, testes e mudanças deve permitir explicar como cada parte funciona e por que foi construída.

## Escopo da fundação

A Etapa 1 oferece uma página temporária e a infraestrutura local de desenvolvimento. Ela usa Next.js com App Router, React, TypeScript estrito e Tailwind CSS. Node.js executa a aplicação e as ferramentas. ESLint, Prettier, Vitest e Playwright apoiam a validação, e Git registra o histórico local.

A Etapa 2 acrescenta tokens de interface, a tipografia Inter, ícones Lucide React e primitivas Radix para os componentes reutilizáveis. A Etapa 3 instala o modelo de persistência no PostgreSQL local, com Drizzle ORM e Drizzle Kit. A Etapa 4 acrescenta Better Auth e Zod para o portal do proprietário. O planejamento segue com GitHub, GitHub Actions e Vercel. A adoção de GSAP depende de uma necessidade concreta de animação.

## Referências

- O planejamento reuniu arquitetura, regras e fluxogramas. [Arquitetura](ARCHITECTURE.md) · [Regras de negócio](BUSINESS_RULES.md)
- O projeto partiu de seis wireframes do MVP e 16 telas desktop de alta fidelidade, do catálogo público ao bloqueio de datas.

O planejamento detalhou o fluxo do catálogo até a confirmação pelo proprietário, os critérios de aceite e a integridade no banco. Os protótipos cobriram catálogo, solicitação, espaços, agenda, reservas e financeiro. [Catálogo público](PUBLIC_CATALOG.md)
