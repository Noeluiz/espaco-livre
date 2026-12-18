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

A varredura cobre os arquivos rastreados e os objetos alcançáveis pelas branches e tags locais. A revisão verificou padrões de tokens, chaves, cookies, valores da configuração local e caminhos de dumps, logs e arquivos temporários. As URLs de credenciais identificadas pertencem ao exemplo de configuração ou a fixtures com valores fictícios. As quatro capturas do README mostram a demonstração. A inspeção dos arquivos de imagem rastreados não encontrou metadados EXIF, IPTC ou XMP.

O histórico contém uma identidade de e-mail de autoria fora do padrão `noreply` do GitHub. Aprovar a publicação do histórico expõe esse metadado. Configurar um endereço `noreply` para commits futuros, se desejado, vale a partir da configuração. A revisão preservou o histórico. [E-mail de autoria no GitHub](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address)

Os avisos da Inter, Lucide, Feather e Leaflet estão documentados. Os direitos de redistribuição da marca, das imagens geradas e das capturas que as incorporam dependem de aprovação do responsável. Os links históricos do Figma e do Miro também exigem uma decisão sobre exposição e compartilhamento. A licença do código próprio aguarda decisão. [Ativos, avisos e opções de licença](ASSET_ATTRIBUTIONS.md)

Os relatórios técnicos da revisão ficam em `out/github-readiness/`, ignorado pelo Git. [Desempenho](PERFORMANCE.md)

### Resultados da revisão final

Foram preservados os 178 cenários. A rodada final aprovou 69 testes unitários, 57 de integração, 14 E2E públicos e 38 E2E autenticados em Chromium desktop e mobile. A primeira rodada autenticada encontrou HTTP 409 no cenário de conflito, porque o deslocamento fixo em relação ao dia atual caiu sobre uma ocupação da demonstração. O teste passou a selecionar um período disponível pelo calendário público e continua enviando as duas solicitações para a mesma data. A suíte completa foi repetida com banco temporário novo.

Formatação, ESLint, TypeScript e build de produção passaram. O npm reportou zero vulnerabilidades conhecidas no lockfile auditado. Foram conferidos os links do README e decodificados o logotipo e as quatro imagens vinculadas.

A inspeção do build em HTTPS local verificou 11 telas em cada perfil, incluindo Home, catálogo, detalhes, mapa, login, painel, financeiro e minutas legais. O navegador registrou zero erros de página e o axe encontrou zero violações nas dez verificações de login, página 404 e minutas. Nas 36 combinações testadas de rota e largura, de 320 a 1920 px, a página não apresentou rolagem horizontal. O login de produção usou cookie `Secure`, `HttpOnly` e `SameSite=Lax`. Os relatórios de teste, auditoria e capturas ficam em `out/github-readiness/`.

## Checklist de publicação

- [x] Revisar código, dados fictícios, minutas, configuração e origem dos ativos.
- [x] Verificar exclusões do Git e procurar credenciais e arquivos privados no histórico.
- [x] Executar o ensaio local de restauração com dados fictícios.
- [ ] Aprovar a publicação do histórico, a exposição dos metadados de autoria e a presença dos links externos do projeto.
- [ ] Confirmar os direitos de redistribuição dos ativos e decidir a licença do código próprio.
- [ ] Aprovar a integração da branch e a criação do repositório público.

## Prontidão

O projeto pode ser apresentado localmente como portfólio. Aguarde as aprovações do checklist antes de publicar o código. As melhorias de desempenho mobile podem continuar após a publicação do portfólio. A operação comercial tem dependências adicionais de revisão jurídica, canal de privacidade, retenção, HTTPS, proteção de ingresso, volume persistente e recuperação ensaiada. [Preparação para produção](PRODUCTION_READINESS.md)

## Integração e publicação após a aprovação

Com a árvore limpa e as decisões acima aprovadas, integre a branch preservando seus commits.

```bash
git status --short --branch
git switch main
git merge --no-ff feat/final-release
git status --short --branch
```

Crie no GitHub um repositório vazio na conta aprovada, com a visibilidade autorizada. Substitua `CONTA` pelo proprietário do repositório. Envie apenas a branch aprovada. [Publicar código existente no GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

```bash
git remote add origin https://github.com/CONTA/espaco-livre.git
git remote -v
git push -u origin main
```
