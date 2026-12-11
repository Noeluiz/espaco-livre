# Roadmap

## Etapa 1 · Fundação

Estrutura local com Next.js, TypeScript, Tailwind CSS, ESLint e Prettier. Inclui a página provisória, documentação inicial, testes com Vitest e Playwright e Git local.

## Etapa 2 · Design system concluído

Tokens semânticos, tipografia local, ícones e componentes reutilizáveis para as interfaces públicas e administrativas. A rota de demonstração `/design-system` reúne exemplos fictícios. Consulte a documentação para verificar os estados, os padrões de acessibilidade e a forma de execução. [Guia do design system](DESIGN_SYSTEM.md)

## Etapa 3 · Banco de dados e integridade

PostgreSQL local com Drizzle, migrations e seed fictício. O banco preserva o histórico e coordena reservas e bloqueios concorrentes com a mesma restrição de integridade. A suíte de integração valida a persistência em uma base temporária. [Guia do banco](DATABASE.md) · [Modelo de dados](DATA_MODEL.md)

## Etapa 4 · Autenticação, autorização e segurança

Login e logout de proprietários, sessões persistentes, painel inicial protegido e consultas restritas por titularidade. [Autenticação](AUTHENTICATION.md) · [Segurança](SECURITY.md)

## Etapa 5 · Gestão de espaços

Cadastro e edição de espaços próprios, listagem com busca, filtros e paginação, visibilidade, comodidades e galeria de fotos. A consulta de disponibilidade e a gestão de bloqueios permanecem no planejamento do MVP. [Gestão de espaços](SPACE_MANAGEMENT.md)

## Etapa 6 · Catálogo público

Home comercial, catálogo público com busca e filtros, detalhes com galeria e exploração geográfica de pontos aproximados autorizados. [Catálogo público](PUBLIC_CATALOG.md)

## Etapas seguintes · Proposta para aprovação

| Etapa                  | Escopo planejado                                                                                                     |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------- |
| 7 · Reservas           | Solicitação pública sem conta, análise pelo proprietário, confirmação sem sobreposição e cancelamento com histórico. |
| Financeiro e dashboard | Registro manual de pagamentos e visão operacional dos espaços e reservas.                                            |
| Preparação de entrega  | Revisão de acessibilidade, testes e publicação autorizada.                                                           |

A execução de cada etapa depende de aprovação.
