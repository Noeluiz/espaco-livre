# Roadmap

## Etapa 1 · Fundação

Estrutura local com Next.js, TypeScript, Tailwind CSS, ESLint e Prettier. Inclui a página provisória, documentação inicial, testes com Vitest e Playwright e Git local.

## Etapa 2 · Design system concluído

Tokens semânticos, tipografia local, ícones e componentes reutilizáveis para as interfaces públicas e administrativas. A rota de demonstração `/design-system` reúne exemplos fictícios. Consulte a documentação para verificar os estados, os padrões de acessibilidade e a forma de execução. [Guia do design system](DESIGN_SYSTEM.md)

## Etapas seguintes · Proposta para aprovação

| Etapa                         | Escopo planejado                                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 3 · Dados e identidade        | Definir o modelo inicial, preparar PostgreSQL e Prisma, e planejar a integração do Auth.js para os proprietários.    |
| 4 · Espaços e disponibilidade | Cadastro e gestão dos espaços do proprietário, consulta de disponibilidade e bloqueios manuais.                      |
| 5 · Reservas                  | Solicitação pública sem conta, análise pelo proprietário, confirmação sem sobreposição e cancelamento com histórico. |
| 6 · Financeiro e dashboard    | Registro manual de pagamentos e visão operacional dos espaços e reservas.                                            |
| 7 · Preparação de entrega     | Revisar as telas aprovadas, acessibilidade e testes. Avaliar GitHub Actions e publicação autorizada na Vercel.       |

A partir da Etapa 3, a divisão é uma proposta técnica sujeita à aprovação de cada etapa. Antes de começar, decidir quais entidades e fluxos do Miro e do Figma entram primeiro e validar como os períodos e a autorização dos proprietários serão representados.
