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

## Evidências locais da Etapa 11

Formatação, ESLint, TypeScript e build passaram. Os 170 cenários anteriores foram preservados, com seis novas verificações distribuídas entre testes unitários, de integração e de navegação. A revisão final aprovou 69 testes unitários, 57 de integração e os 50 cenários de navegador. A passagem pública serial aprovou 14. Na suíte do proprietário, 35 passaram na execução completa, e o cadastro desktop passou isoladamente em banco novo após exceder o tempo quando o build rodava em paralelo. A tentativa automática dentro da execução anterior encontrou o registro que a primeira tentativa já havia criado.

O build foi revisado com `npm run start` atrás de um proxy HTTPS local e banco PostgreSQL fictício. A revisão navegou por 11 telas em desktop e celular, conferiu a ausência do indicador do Next.js e verificou o cookie de sessão `Secure`, `HttpOnly` e `SameSite=Lax`. O navegador não registrou erro de página nem requisição da aplicação a outras origens nessas jornadas. A verificação automatizada com axe encontrou zero violações nas três minutas, no login e na 404, em desktop e celular. Seis rotas foram verificadas nas larguras de 320 a 1920 px, sem rolagem horizontal da página.

O ensaio conferiu 2 proprietários, 2 espaços, 3 referências de imagens, 10 reservas, 7 pagamentos e 7 ocupações. A exportação e cópia levaram 460 ms, e a restauração e cópia levaram 425 ms com essa massa. O WebP recuperado correspondeu ao SHA-256 original. O registro oficial do npm reportou zero vulnerabilidades conhecidas para as dependências auditadas.

A galeria, os relatórios do Lighthouse, a auditoria das dependências e o log do ensaio ficam em `out/final-review/`, ignorado pelo Git. As prévias selecionadas no README estão em `docs/screenshots/`. [Comparativo de desempenho](PERFORMANCE.md)

## Revisão final de publicação

A correção de autenticação foi registrada separadamente em `6055925`. O comando de desenvolvimento inicia em `127.0.0.1:3003`, o formulário aguarda a hidratação e o status 403 informa a recusa da origem. O PostgreSQL e as credenciais locais foram preservados. Os testes de integração verificam origem, rate limiting e sessões. Os testes de navegador cobrem as contas de proprietários e o isolamento. [Diagnóstico de autenticação](AUTHENTICATION.md)

A varredura examinou os arquivos rastreados e o histórico alcançável pelas referências locais. Verificou padrões de tokens, chaves e cookies, valores da configuração local e nomes de dumps, logs e arquivos temporários. Nos itens examinados, não foram encontradas credenciais reais. As URLs com credenciais correspondem a exemplos e fixtures com valores fictícios. As quatro capturas do README mostram a demonstração e a inspeção de metadados das imagens rastreadas não encontrou EXIF, IPTC ou XMP. O PostgreSQL e o `.env` locais foram preservados.

### Validação do encerramento em 18 de dezembro de 2026

Os 178 cenários passaram. Foram 69 testes unitários, 57 de integração, 14 E2E públicos e 38 E2E da suíte autenticada. As duas suítes de navegador usaram Chromium desktop e mobile. Integração e autenticação usaram bancos temporários e conferiram a criação de conta, sessão e isolamento entre proprietários. O ajuste anterior em `455d215` seleciona datas livres no calendário para exercitar a concorrência. A execução de encerramento passou sem reexecuções de testes. O servidor de desenvolvimento registrou duas mensagens de erro de stream na passagem pelo teste que interrompe a cartografia deliberadamente. O teste confirmou o estado de contingência nos dois perfis.

Formatação, ESLint, TypeScript e build de produção passaram. O npm reportou zero vulnerabilidades conhecidas no conjunto auditado. A revisão conferiu as referências relativas do README e decodificou o logotipo e as quatro capturas. Os relatórios do encerramento ficam em `out/portfolio-close/`, ignorado pelo Git.

Na revisão anterior, o build em HTTPS local foi inspecionado em 11 telas por perfil, incluindo Home, catálogo, detalhes, mapa, login, painel, financeiro e minutas legais. O navegador registrou zero erros de página. O axe encontrou zero violações nas dez verificações de login, página 404 e minutas. As 36 combinações testadas de rota e largura, de 320 a 1920 px, ficaram sem rolagem horizontal da página. O login de produção usou cookie `Secure`, `HttpOnly` e `SameSite=Lax`. As evidências anteriores ficam em `out/github-readiness/`.

### Privacidade do histórico

A documentação atual tem referências internas relativas em lugar dos endereços privados do Figma e do Miro. A varredura também verificou caminhos absolutos de perfis locais no conteúdo atual e no histórico, sem ocorrências nesse escopo. As 25 revisões originais alcançáveis pela futura publicação ainda contêm links privados e uma única identidade de e-mail fora do padrão `noreply` em metadados de autoria ou de committer. As 11 branches locais alcançam pelo menos uma dessas revisões. `out/portfolio-close/historical-privacy.json` relaciona os hashes, arquivos e referências afetados sem expor endereços.

O Git deste repositório usa o nome Noé Luiz Pacheco Gonçalves e o `noreply` oficial da conta Noeluiz a partir do encerramento. A mudança vale para novos commits. Os objetos anteriores carregam o endereço original mesmo que uma ferramenta mostre outro endereço usando `.mailmap`. [Referência de e-mails do GitHub](https://docs.github.com/en/account-and-profile/reference/email-addresses-reference)

O proprietário pode autorizar uma revisão do histórico em clone isolado ou aprovar uma cópia pública do conteúdo revisado com um novo commit inicial, mantendo o histórico completo no repositório local privado. Limitar o acesso aos quadros reduz a possibilidade de acesso, mas os endereços ainda ficariam visíveis no histórico. Uma reescrita altera os hashes a partir do primeiro commit afetado e pode invalidar assinaturas e referências. Cópias anteriores continuam contendo os dados originais. [Efeitos de reescrever o histórico](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)

Se o proprietário autorizar a reescrita, primeiro registre as referências e crie um backup em diretório privado já existente, fora do repositório. Confira a integridade e teste a recuperação das referências em um clone local descartável. O bundle contém metadados e links históricos e deve ficar privado. A configuração local, o `.env` e o banco de dados ficam fora desse backup do Git. Faça a revisão apenas no clone, confira a árvore resultante e repita as auditorias de privacidade, segredos e ativos nas referências destinadas ao GitHub. [Manual do Git bundle](https://git-scm.com/docs/git-bundle)

```powershell
git bundle create ../backup-privado/espaco-livre-antes-da-limpeza.bundle --all
git bundle verify ../backup-privado/espaco-livre-antes-da-limpeza.bundle
git bundle list-heads ../backup-privado/espaco-livre-antes-da-limpeza.bundle
```

### Licença e ativos

O arquivo `LICENSE` registra os direitos reservados do código próprio em português e inglês. Os avisos da Inter, Lucide, Feather, Leaflet e Natural Earth constam do inventário de ativos. A redistribuição da marca e seus derivados, das imagens geradas e das capturas que os incorporam ainda precisa de confirmação ou da aprovação de substitutos com termos comprovados. A análise cobre o conteúdo que será efetivamente publicado, inclusive versões históricas se forem incluídas. [Direitos do código próprio](../LICENSE) · [Inventário e alternativas](ASSET_ATTRIBUTIONS.md)

## Checklist de publicação

- [x] Revisar dados fictícios, minutas, configuração e origem dos ativos.
- [x] Conferir links e capturas do README e remover referências privadas da versão atual.
- [x] Verificar exclusões, buscar credenciais no histórico e configurar o `noreply` local.
- [x] Registrar os direitos reservados em português e inglês e os avisos de terceiros.
- [x] Validar 178 testes, formatação, ESLint, TypeScript, build e auditoria npm.
- [x] Executar o ensaio local de restauração com dados fictícios.
- [x] Autorizar a integração local de `feat/final-release` à `main` por merge com dois pais, após as validações.
- [ ] Aprovar e executar o tratamento do e-mail e dos links históricos na cópia destinada ao GitHub.
- [ ] Confirmar os direitos de redistribuição dos ativos pendentes ou aprovar uma composição pública com ativos autorizados.
- [ ] Obter autorização expressa para criar o repositório público e enviar a `main` revisada.

## Prontidão

O projeto está pronto para apresentação local. A publicação externa continua bloqueada pelas pendências do checklist. Os últimos resultados de desempenho mobile documentados foram 87 na Home, 85 no catálogo e 88 no detalhe. Essas limitações ficam fora dos bloqueios do portfólio. A hospedagem foi adiada. A operação comercial depende de revisão das minutas, canal de privacidade, retenção, HTTPS, proteção de ingresso, volume persistente e recuperação ensaiada. [Desempenho](PERFORMANCE.md) · [Preparação para produção](PRODUCTION_READINESS.md)

## Publicação após a aprovação

A conta e o nome definidos para o futuro repositório público são `Noeluiz/espaco-livre`. Execute os comandos abaixo somente depois de resolver os bloqueios, obter autorização expressa de publicação e criar o repositório vazio. Use a `main` da cópia que passou pelas auditorias para publicação. [Publicar código existente no GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

```powershell
git remote add origin https://github.com/Noeluiz/espaco-livre.git
git push -u origin main
```

**Descrição sugerida**

Sistema full stack de gerenciamento de espaços para eventos, reservas, disponibilidade e controle financeiro, desenvolvido com Next.js, TypeScript e PostgreSQL.

**Tópicos sugeridos**

`nextjs`, `typescript`, `postgresql`, `react`, `drizzle-orm`, `tailwindcss`, `playwright`, `booking-system`, `portfolio-project`
