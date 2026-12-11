# Entrega inicial do EspaçoLivre

## Escopo entregue

- Marca oficial no cabeçalho e rodapé públicos, no login e no painel, com versões WebP para duas densidades, favicon ICO, ícone PNG, ícone Apple e imagem de compartilhamento.
- Minutas públicas interligadas, avisos nos formulários e exibição de canal de privacidade mediante configuração. [Inventário e procedimento para direitos dos titulares](PRIVACY.md)
- Metadados por página, Open Graph, robots, sitemap e páginas de erro. O modo de demonstração bloqueia a indexação. Fichas dos proprietários do seed ou com mídia ilustrativa recebem identificação e ficam fora do sitemap.
- Ensaio executável de restauração com bancos e diretórios isolados. Valida contagens, referência do banco e hash do arquivo restaurado. [Procedimento operacional](PRODUCTION_READINESS.md)

## Segurança revisada

| Risco               | Controle presente e limite                                                                                                                                                                |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Abuso               | Limites em banco para acesso, solicitações e operações autenticadas. O ingresso público ainda exige limites de tráfego, de tamanho e de tempo, além de monitoramento de picos.            |
| Sessão e CSRF       | Origem exata para escritas, sessão revogável e cookie essencial de até 8 horas. Operação comercial requer HTTPS, segredos protegidos e plano de rotação.                                  |
| IDOR e isolamento   | Consultas e escritas privadas verificam titularidade no servidor. A referência pública de reserva não permite consultar contatos ou notas privadas.                                       |
| XSS e SQL injection | Renderização escapada pelo React, CSP de produção, validação com Zod e parametrização no Drizzle.                                                                                         |
| Mídia               | Upload valida tipo real, dimensões e volume de dados e recodifica em WebP. A entrega pública revalida publicação. O armazenamento de produção demanda volume durável e backup coordenado. |
| Exposição acidental | Credenciais, dumps, logs, caches, dependências instaladas e saídas de testes ficam fora do Git. As capturas selecionadas para o README usam dados fictícios.                              |

[Revisão da Etapa 10](SECURITY.md) · [Dados pessoais, armazenamento e retenção](PRIVACY.md)

## Evidências locais

Formatação, ESLint, TypeScript e build passaram. Os 170 cenários anteriores foram preservados, com seis novas verificações distribuídas entre testes unitários, de integração e de navegação. A revisão final aprovou 69 testes unitários, 57 de integração e os 50 cenários de navegador. A passagem pública serial aprovou 14. Na suíte do proprietário, 35 passaram na execução completa, e o cadastro desktop passou isoladamente em banco novo após exceder o tempo quando o build rodava em paralelo. A tentativa automática dentro da execução anterior encontrou o registro que a primeira tentativa já havia criado.

O build foi revisado com `npm run start` atrás de um proxy HTTPS local e banco PostgreSQL fictício. A revisão navegou por 11 telas em desktop e celular, conferiu a ausência do indicador do Next.js e verificou o cookie de sessão `Secure`, `HttpOnly` e `SameSite=Lax`. O navegador não registrou erro de página nem requisição da aplicação a outras origens nessas jornadas. A verificação automatizada com axe encontrou zero violações nas três minutas, no login e na 404, em desktop e celular. Seis rotas foram verificadas nas larguras de 320 a 1920 px, sem rolagem horizontal da página.

O ensaio conferiu 2 proprietários, 2 espaços, 3 referências de imagens, 10 reservas, 7 pagamentos e 7 ocupações. A exportação e cópia levaram 460 ms, e a restauração e cópia levaram 425 ms com essa massa. O WebP recuperado correspondeu ao SHA-256 original. O registro oficial do npm reportou zero vulnerabilidades conhecidas para as dependências auditadas.

A galeria, os relatórios do Lighthouse, a auditoria das dependências e o log do ensaio ficam em `out/final-review/`, ignorado pelo Git. As prévias selecionadas no README estão em `docs/screenshots/`. [Comparativo de desempenho](PERFORMANCE.md)

## Auditoria para futura publicação

A varredura local analisou os 20 commits anteriores à entrega e 443 versões textuais do histórico. Os padrões incluíram chaves privadas, tokens reconhecíveis e valores locais de configuração, sem reproduzi-los na saída. Nenhum caminho de configuração privada, cache, dump, log ou dependência instalada e nenhum material correspondente aos padrões foram detectados. O histórico contém um endereço de autoria fora do padrão `noreply`. O responsável deve aprovar a exposição dos metadados antes da publicação.

- As fotos dos espaços fictícios e do hero foram geradas para o projeto, e as imagens oficiais vieram do responsável. Confirme autorização de redistribuição da marca e das fotos. [Origem do material do catálogo](PUBLIC_CATALOG.md) · [Fotos da gestão](SPACE_MANAGEMENT.md)
- A Inter mantém a licença OFL 1.1 no pacote distribuído. As camadas utilizadas do Natural Earth são de domínio público com crédito na interface. Preserve os avisos aplicáveis às dependências distribuídas. [Inter](https://github.com/rsms/inter/blob/master/LICENSE.txt) · [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)
- MIT é permissiva e preserva o aviso. Apache 2.0 acrescenta termos expressos de patentes e obrigações de aviso. GPLv3 estabelece copyleft para a distribuição do software coberto. Manter o repositório privado enquanto se decide conserva o controle sobre acesso e uso. [MIT](https://choosealicense.com/licenses/mit/) · [Apache 2.0](https://choosealicense.com/licenses/apache-2.0/) · [GPLv3](https://choosealicense.com/licenses/gpl-3.0/) · [Licenciamento no GitHub](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository)

## Checklist de publicação

- [x] Revisar código, dados fictícios, minutas, configuração e origem dos ativos.
- [x] Verificar exclusões do Git e procurar credenciais e arquivos privados no histórico.
- [x] Executar o ensaio local de restauração com dados fictícios.
- [ ] Aprovar a publicação do histórico e dos metadados de autoria. Revisar o acesso às referências externas do projeto.
- [ ] Confirmar os direitos de redistribuição dos ativos e escolher a licença do código.
- [ ] Definir responsável e canal de privacidade, validar as minutas e aprovar prazos de retenção e responsabilidades.
- [ ] Provisionar HTTPS, segredos, banco de menor privilégio, volume, proteção de ingresso, logs e alertas. Ensaiar recuperação no provedor e aprovar RPO e RTO.
- [ ] Usar dados autorizados na operação, manter a demonstração isolada e revisar os controles de indexação no domínio aprovado.

## Prontidão

O projeto demonstra localmente a jornada do portfólio, incluindo solicitações, isolamento das contas e lançamentos manuais. A publicação do portfólio depende das decisões sobre o histórico e os direitos dos ativos. A operação comercial requer também revisão jurídica, infraestrutura e validação com dados e volumes representativos.
