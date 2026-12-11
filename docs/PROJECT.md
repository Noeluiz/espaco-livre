# Projeto EspaçoLivre

O EspaçoLivre pretende ajudar proprietários de chácaras, salões de festas e áreas de lazer a administrar horários, solicitações de reserva, bloqueios e recebimentos. Para os clientes, o MVP prevê uma forma de consultar a disponibilidade e solicitar uma reserva sem criar conta.

O projeto também faz parte de um portfólio para oportunidades de desenvolvimento front-end e full stack júnior. O histórico de decisões, testes e mudanças deve permitir explicar como cada parte funciona e por que foi construída.

## Escopo da fundação

A Etapa 1 oferece uma página temporária e a infraestrutura local de desenvolvimento. Ela usa Next.js com App Router, React, TypeScript estrito e Tailwind CSS. Node.js executa a aplicação e as ferramentas. ESLint, Prettier, Vitest e Playwright apoiam a validação, e Git registra o histórico local.

A Etapa 2 acrescenta tokens de interface, a tipografia Inter, ícones Lucide React e primitivas Radix para os componentes reutilizáveis. A Etapa 3 instala o modelo de persistência no PostgreSQL local, com Drizzle ORM e Drizzle Kit. A Etapa 4 acrescenta Better Auth e Zod para o portal do proprietário. O planejamento segue com GitHub, GitHub Actions e Vercel. A adoção de GSAP depende de uma necessidade concreta de animação.

## Referências

- Planejamento de arquitetura, regras e fluxogramas. Quadro do EspaçoLivre no Miro
- Seis wireframes do MVP e 16 telas desktop de alta fidelidade, do catálogo público ao bloqueio de datas. Arquivo do EspaçoLivre no Figma

O quadro do Miro detalha o fluxo do catálogo até a confirmação pelo proprietário, os critérios de aceite e a proposta de integridade no banco. O Figma reúne telas públicas de catálogo e solicitação e telas do proprietário para espaços, agenda, reservas e financeiro. A Etapa 6 entrega a home pública, a exploração por lista e mapa e os detalhes dos espaços ativos. [Catálogo público](PUBLIC_CATALOG.md)
