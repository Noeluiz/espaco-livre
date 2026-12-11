# Arquitetura

O EspaçoLivre adota um monólito modular. A aplicação roda como um único projeto Next.js. À medida que o produto crescer, os módulos organizarão regras e fluxos por responsabilidade dentro do mesmo código.

## Estrutura

| Diretório        | Responsabilidade                                                                    |
| ---------------- | ----------------------------------------------------------------------------------- |
| `src/app`        | Páginas, layouts e rotas do App Router                                              |
| `src/components` | Componentes reutilizados por mais de uma área                                       |
| `src/features`   | Módulos de autenticação, espaços, reservas, disponibilidade, pagamentos e dashboard |
| `src/lib`        | Configurações e utilitários compartilhados                                          |
| `src/server`     | Infraestrutura e serviços compartilhados exclusivos do servidor                     |
| `src/types`      | Tipos usados por mais de um módulo                                                  |
| `public`         | Recursos estáticos acessíveis pelo navegador                                        |
| `scripts`        | Comandos locais que exigem configuração multiplataforma                             |
| `tests/unit`     | Testes isolados com Vitest                                                          |
| `tests/e2e`      | Testes de navegação com Playwright                                                  |
| `docs`           | Documentação técnica e de produto                                                   |

Somente `src/app` contém código da aplicação na fundação. Os outros diretórios de código têm marcadores para que o Git registre a estrutura inicial. Em etapas futuras, um componente, tipo ou utilitário começa no módulo que o utiliza. A extração para uma pasta compartilhada faz sentido quando mais de um módulo precisa dele.

## Decisões da Etapa 1

- O App Router mapeia `src/app/page.tsx` para `/` e usa `src/app/layout.tsx` para definir o documento e os metadados. A página usa um componente de servidor, pois seu conteúdo é estático.
- Tailwind CSS cuida da composição responsiva. O CSS global contém o estilo da ilustração decorativa e usa tipografia do sistema.
- TypeScript opera com `strict: true`. O script de checagem gera os tipos de rotas antes de verificar o código, e o ESLint roda separadamente do build.
- O ESLint usa as regras recomendadas de JavaScript e TypeScript e aplica o plugin oficial do Next.js ao código da aplicação. A configuração direta mantém compatibilidade com o ESLint 10.
- Vitest renderiza a página isoladamente. Playwright verifica a rota em Chromium com configurações desktop e mobile, usando um servidor local separado.
- O lockfile registra as versões resolvidas para instalações reproduzíveis com `npm ci`.

## Fronteiras dos próximos módulos

Os componentes compartilhados da Etapa 2 ficam em `src/components/ui`. A demonstração vive em `src/app/design-system` e usa componentes de cliente para as interações de diálogo, menu e paginação. Os tokens e a verificação de acesso à demonstração estão descritos no [guia do design system](DESIGN_SYSTEM.md).

As páginas e rotas serão pontos de entrada para os fluxos. Cada módulo deverá concentrar sua lógica de negócio e chamar a infraestrutura de persistência pelo lado do servidor. A confirmação de uma reserva terá validação de permissão, transação e proteção contra conflitos no PostgreSQL.

O desenho dos dados, a escolha das restrições no banco e a forma de integração entre módulos serão decididos quando esses fluxos entrarem no escopo. Consulte [as regras de negócio](BUSINESS_RULES.md) antes de modelá-los.

O Miro propõe uma entidade `Occupancy` para representar os períodos ocupados e centralizar a restrição de exclusão GiST por espaço e intervalo. A proposta depende de validar o suporte à extensão `btree_gist` no Neon e de testar confirmações e bloqueios concorrentes. Modelo de dados e integridade no Miro
