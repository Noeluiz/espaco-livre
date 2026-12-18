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

## Etapa 7 · Reservas e disponibilidade

Calendário público, envio de solicitação sem conta, lista e detalhes para o proprietário e calendário de ocupação com bloqueios manuais. Confirmações usam as regras de concorrência e histórico do PostgreSQL. [Reservas e disponibilidade](BOOKING_MANAGEMENT.md)

## Etapa 8 · Dashboard e gestão financeira

Indicadores com filtros e comparação temporal, gráficos, saldos, recebimentos manuais, estornos rastreáveis e CSV. [Gestão financeira](FINANCIAL_MANAGEMENT.md)

## Etapa 9 · Refinamento visual e experiência

Identidade verde com superfícies neutras, tipografia editorial no catálogo e navegação compacta no painel. As datas civis usam DD/MM/AAAA e a solicitação apresenta uma referência copiável. A revisão do mapa trata redimensionamento, desmontagem e indisponibilidade da base. [Revisão visual](VISUAL_REFINEMENT.md)

A proteção contra abuso conserva os limites locais existentes. A resistência a abuso distribuído segue como pendência técnica.

## Etapa 10 · Segurança, desempenho e qualidade final

CSP e cabeçalhos de produção, limites para operações autenticadas, códigos de reserva sem colisão entre UUIDs, fotografias responsivas e revisão de estabilidade no build de produção. A revisão inclui desempenho, navegação, acessibilidade e tratamento das pendências de publicação. [Segurança](SECURITY.md) · [Desempenho](PERFORMANCE.md) · [Preparação para produção](PRODUCTION_READINESS.md)

## Etapa 11 · Finalização do produto

Identidade visual oficial, minutas de privacidade, termos e cookies, metadados e bloqueio de indexação da demonstração. Inclui ensaio de restauração, evidências do build de produção e auditoria para futura publicação. [Entrega final](FINAL_RELEASE.md) · [Privacidade](PRIVACY.md)

## Próximas decisões

O desenvolvimento inicial termina com a Etapa 11. O código próprio tem direitos reservados. A cópia para publicação tem histórico sanitizado e confirmação de origem e redistribuição dos ativos do portfólio. O envio ao GitHub depende de autorização expressa. Uma demonstração hospedada requer ambiente isolado com dados fictícios. A operação comercial requer revisão das minutas, canal de privacidade, provisionamento e validação da infraestrutura. [Checklist de publicação](FINAL_RELEASE.md#checklist-de-publicação)

A execução de cada etapa depende de aprovação.
