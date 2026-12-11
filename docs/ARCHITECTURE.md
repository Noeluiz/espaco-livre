# Arquitetura

O EspaçoLivre adota um monólito modular. A aplicação roda como um único projeto Next.js. À medida que o produto crescer, os módulos organizarão regras e fluxos por responsabilidade dentro do mesmo código.

## Estrutura

| Diretório           | Responsabilidade                                                                    |
| ------------------- | ----------------------------------------------------------------------------------- |
| `src/app`           | Páginas, layouts e rotas do App Router                                              |
| `src/components`    | Componentes reutilizados por mais de uma área                                       |
| `src/features`      | Módulos de autenticação, espaços, reservas, disponibilidade, pagamentos e dashboard |
| `src/lib`           | Configurações e utilitários compartilhados                                          |
| `src/server`        | Infraestrutura e serviços compartilhados exclusivos do servidor                     |
| `drizzle`           | Migrations SQL, snapshots e registro de geração                                     |
| `src/types`         | Tipos usados por mais de um módulo                                                  |
| `public`            | Recursos estáticos acessíveis pelo navegador                                        |
| `scripts`           | Comandos locais que exigem configuração multiplataforma                             |
| `tests/unit`        | Testes isolados com Vitest                                                          |
| `tests/e2e`         | Testes de navegação com Playwright                                                  |
| `tests/integration` | Testes de integridade em PostgreSQL temporário                                      |
| `docs`              | Documentação técnica e de produto                                                   |

Somente `src/app` contém código da aplicação na fundação. Os outros diretórios de código têm marcadores para que o Git registre a estrutura inicial. Em etapas futuras, um componente, tipo ou utilitário começa no módulo que o utiliza. A extração para uma pasta compartilhada faz sentido quando mais de um módulo precisa dele.

## Decisões da Etapa 1

- O App Router mapeia `src/app/page.tsx` para `/` e usa `src/app/layout.tsx` para definir o documento e os metadados. A página usa um componente de servidor, pois seu conteúdo é estático.
- Tailwind CSS cuida da composição responsiva. O CSS global contém o estilo da ilustração decorativa e usa tipografia do sistema.
- TypeScript opera com `strict: true`. O script de checagem gera os tipos de rotas antes de verificar o código, e o ESLint roda separadamente do build.
- O ESLint usa as regras recomendadas de JavaScript e TypeScript e aplica o plugin oficial do Next.js ao código da aplicação. A configuração direta mantém compatibilidade com o ESLint 10.
- Vitest renderiza a página isoladamente. Playwright verifica a rota em Chromium com configurações desktop e mobile, usando um servidor local separado.
- O lockfile registra as versões resolvidas para instalações reproduzíveis com `npm ci`.

## Interface e persistência

Os componentes compartilhados da Etapa 2 ficam em `src/components/ui`. A demonstração vive em `src/app/design-system` e usa componentes de cliente para as interações de diálogo, menu e paginação. Os tokens e a verificação de acesso à demonstração estão descritos no [guia do design system](DESIGN_SYSTEM.md).

A Etapa 3 adota Drizzle ORM para as tabelas e consultas tipadas, Drizzle Kit para gerar migrations e SQL explícito para a integridade temporal. O acesso da aplicação fica em `src/server/db/index.ts` e a configuração local do PostgreSQL fica no Compose. A página inicial e a demonstração do design system continuam independentes da conexão.

Os módulos chamam essa infraestrutura pelo servidor. A Etapa 4 centraliza a sessão do proprietário e exige o vínculo de titularidade em cada consulta administrativa. O banco garante a atomicidade da transição de status, da ocupação e do histórico e arbitra conflitos por uma constraint GiST. [Banco de dados local](DATABASE.md) · [Autenticação](AUTHENTICATION.md)

A tabela `occupancies` concretiza o modelo proposto no Miro. O Postgres local usa `btree_gist` para combinar o espaço com o período em uma única restrição. O roteiro anterior previa Prisma. A Etapa 3 adota Drizzle conforme o novo escopo, com validação da extensão e da concorrência no ambiente local. Modelo de dados e integridade no Miro

O módulo `src/features/spaces` organiza o contrato Zod, o serviço de persistência, os handlers e o adaptador de imagens. Server Components compõem páginas e consultam o serviço. O formulário de cliente mantém campos e prévias. Operações de escrita e mídia entram pelos Route Handlers e autenticam a conta antes de acessar o recurso protegido. [Gestão de espaços](SPACE_MANAGEMENT.md)

`src/features/catalog` concentra parâmetros de URL, projeções públicas do banco e a interface do catálogo. A Home e o catálogo têm rotas separadas no App Router e compartilham os componentes públicos. A consulta do mapa reutiliza os predicados dos cards e limita o número de pontos na mesma leitura de banco. O endpoint de mídia pública verifica publicação a cada pedido e compartilha o adaptador de armazenamento com o portal. O mapa roda no cliente e carrega a base regional e as rodovias em GeoJSON estático da própria aplicação. [Catálogo público](PUBLIC_CATALOG.md)

`src/features/bookings` concentra datas civis, validação, consultas públicas, mutações do proprietário e interfaces de calendário. As rotas `/admin/reservas` e `/admin/calendario` exigem sessão e verificam a titularidade na consulta. Os Route Handlers limitam o corpo e validam origem nas mutações. O PostgreSQL coordena status, histórico e ocupações com os gatilhos da Etapa 3. [Reservas e disponibilidade](BOOKING_MANAGEMENT.md)

`src/features/finance` concentra contratos de valores e períodos, agregações do dashboard, consultas de saldo, transações e exportação CSV. `/admin` e `/admin/financeiro` compõem as telas. Os Route Handlers de pagamentos aplicam sessão, origem, validação e titularidade. O PostgreSQL serializa gravações por reserva e protege o saldo e o histórico com gatilhos. [Gestão financeira](FINANCIAL_MANAGEMENT.md)
