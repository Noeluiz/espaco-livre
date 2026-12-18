# Desempenho e estabilidade

## Método

O laboratório usa `npm run build` e `npm run start` com PostgreSQL temporário, dados fictícios e HTTPS no loopback. As duas versões usam o mesmo Chrome, Lighthouse 12.8.2, páginas, configuração de dispositivo e limitação simulada do Lighthouse. Cada relatório corresponde a uma execução local da página. Para os tempos de navegação no Playwright, a comparação usa a mediana de três carregamentos com o mesmo perfil desktop. A transferência JavaScript usa o tamanho codificado das requisições observadas por navegação, inclusive recursos servidos pelo cache do navegador.

LCP e CLS são medidas de laboratório neste relatório. TBT mede bloqueio sintético durante o carregamento. Para avaliar Core Web Vitals de campo e INP, colete amostras reais da futura publicação em condições representativas. [Pontuação Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring) · [Total Blocking Time](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time)

## Lighthouse antes e depois

As notas aparecem na ordem desempenho, acessibilidade, boas práticas e SEO. CLS tem três casas decimais. Os tempos estão em milissegundos.

| Página e perfil  | Notas                         | LCP           | CLS           | TBT       |
| ---------------- | ----------------------------- | ------------- | ------------- | --------- |
| Home desktop     | 99/100/96/63 → 99/100/100/66  | 951 → 848     | 0,001 → 0,000 | 10 → 0    |
| Catálogo desktop | 100/100/96/63 → 99/100/100/66 | 785 → 825     | 0,003 → 0,000 | 5 → 8     |
| Detalhes desktop | 99/100/96/58 → 99/100/100/69  | 945 → 963     | 0,005 → 0,000 | 0 → 1     |
| Home mobile      | 85/100/96/63 → 91/100/100/66  | 4.095 → 3.424 | 0,000 → 0,000 | 82 → 96   |
| Catálogo mobile  | 83/100/96/63 → 86/100/100/66  | 4.065 → 4.007 | 0,077 → 0,000 | 111 → 121 |
| Detalhes mobile  | 82/100/96/58 → 89/100/100/69  | 4.522 → 3.708 | 0,000 → 0,000 | 120 → 78  |

No Lighthouse mobile, o tráfego de imagens caiu de 813 para 390 KiB na Home, de 1.664 para 721 KiB no catálogo e de 441 para 198 KiB nos detalhes. O JavaScript transferido foi de 148 para 182 KiB na Home, de 191 para 188 KiB no catálogo e de 213 para 210 KiB nos detalhes. Um ajuste intermediário da CSP carregava uma parcela maior do Zod no cliente. A configuração final mantém os imports estáticos e usa o modo interpretado no navegador.

As metas de acessibilidade e boas práticas foram atingidas nas seis medições. O resultado de acessibilidade cobre as verificações automatizadas, complementadas por teclado, modais e redimensionamento. A indexação local está desativada e limita o score de SEO. O desempenho mobile do catálogo e dos detalhes ficou abaixo de 90. Os traces indicam latência até a pintura da maior imagem e apontam CSS bloqueante no catálogo. Para a futura homologação, meça a primeira resposta sob carga, o caminho crítico de CSS do catálogo e a possibilidade de pré-gerar variantes de capa no momento do upload.

## Navegações desktop

| Rota         | TTFB (ms) | Tempo até load (ms) | JavaScript (KiB) |
| ------------ | --------- | ------------------- | ---------------- |
| Home         | 35 → 33   | 102 → 129           | 144,5 → 176,7    |
| Catálogo     | 21 → 16   | 129 → 107           | 186,5 → 181,6    |
| Detalhes     | 155 → 33  | 196 → 124           | 207,9 → 203,1    |
| Mapa         | 19 → 24   | 65 → 107            | 186,5 → 181,6    |
| Login        | 16 → 28   | 48 → 122            | 150,9 → 150,9    |
| Painel       | 54 → 78   | 95 → 186            | 183,7 → 183,7    |
| Meus espaços | 56 → 54   | 90 → 199            | 197,2 → 197,2    |
| Reservas     | 56 → 65   | 96 → 172            | 191,1 → 191,2    |
| Calendário   | 36 → 37   | 82 → 119            | 205,0 → 205,0    |
| Financeiro   | 43 → 43   | 77 → 138            | 193,6 → 193,7    |

O tempo até `load` cresceu no painel e nas demais páginas privadas, com JavaScript transferido próximo da linha de base. A amostra local não identifica o custo isolado de cada etapa. Na homologação, separe resposta da API, renderização no navegador e carregamento de mídia privada com massa e usuários representativos.

## Alterações medidas

- As imagens pedem WebP em larguras permitidas, com prioridade para a primeira foto do catálogo e a imagem principal dos detalhes. O servidor valida a publicação da foto a cada requisição. Um cache em memória limitado a 32 entradas reaproveita transformações por arquivo original e largura. A resposta HTTP permanece `no-store` e a foto ampliada usa a imagem original normalizada.
- O Inter latino já instalado recebe preload e fallback com métricas ajustadas via `next/font/local`. A mesma família se mantém para os títulos e textos que já a usavam. A consulta inicial da Home pula as comodidades, que são apresentadas nos filtros do catálogo.
- As listas são paginadas. A consulta de catálogo usa uma seleção de capa no próprio SQL com o índice de espaço e posição. A página de detalhes consulta espaço, imagens e comodidades em uma transação com snapshot, seguida de uma consulta de similares. O painel financeiro consulta conjuntos agrupados com titularidade, sem uma chamada individual por reserva.
- A cartografia e o Leaflet carregam sob demanda. A lista continua navegável na falha simulada do arquivo regional. A política de mídia mantém a atribuição cartográfica e a consulta da situação atual do espaço.

Os planos de leitura na base reduzida usaram `spaces_public_price_idx` para a lista por diária, `reservations_space_status_start_idx` e `payments_reservation_paid_idx` no recorte financeiro e `occupancies_space_start_idx` na consulta de períodos. São recortes representativos medidos em milissegundos e com dados fictícios. Uma massa de homologação representativa ainda é necessária para avaliar distribuição, filtros por texto e concorrência sob carga.

## Reprodução de falhas

A mensagem `The destination stream errored while writing data` voltou a aparecer no servidor de desenvolvimento. Um trace da navegação pública a frio registrou uma requisição para `/espacos` abortada sem resposta HTTP após o limite de espera da suíte. A mensagem do React Server Components descreve o erro do destino gravável, e o log genérico não identifica a causa de todas as ocorrências. As asserções de abertura do catálogo e do editor conservam o destino e o conteúdo esperados e usam até 15 segundos para a compilação a frio em modo dev.

A inspeção com Chrome limpo registra console, rede e eventos CDP da área Issues. Erros negativos deliberados, como negar conta fictícia e interromper o GeoJSON, permanecem visíveis nos resultados. O laboratório verifica hidratação, navegação repetida, redimensionamento e desmontagem com zoom. A aba Issues do navegador da primeira revisão não está incluída na evidência da tarefa.

Na linha de base apareceu `FormEmptyIdAndNameAttributesForInputError`. Foram adicionados identificadores aos controles encontrados. Após ativar a CSP, o Zod disparou um aviso de avaliação dinâmica ao sondar o ambiente. O navegador agora usa o modo interpretado da biblioteca. A medição final registrou zero Issues, erros JavaScript e erros de stream de produção. A rede registrou cancelamentos de navegação, a falha cartográfica simulada e o 401 esperado da conta fictícia.

Os relatórios brutos, medições, capturas e sumários da revisão ficam em `out/production-review/`, fora do Git.

## Etapa 11 · Comparação com a entrega da Etapa 10

Lighthouse 12.8.2, build servido por `npm run start`, proxy HTTPS em loopback e dados fictícios. A comparação usa os mesmos três endereços, o perfil mobile simulado de 412 × 823 e a configuração desktop. Cada resultado descreve uma rodada de laboratório. As medições podem variar em execuções distintas e não representam a experiência de usuários reais no provedor.

| Tela     | Mobile, nota 10 → 11 | LCP mobile 10 → 11 | TBT mobile 10 → 11 | Desktop, nota 10 → 11 | LCP desktop 10 → 11 |
| -------- | -------------------: | -----------------: | -----------------: | --------------------: | ------------------: |
| Home     |              91 → 83 |   3.424 → 4.039 ms |        96 → 202 ms |              99 → 100 |        848 → 822 ms |
| Catálogo |              86 → 89 |   4.007 → 3.436 ms |       121 → 160 ms |               99 → 99 |        825 → 868 ms |
| Detalhe  |              89 → 85 |   3.708 → 3.926 ms |        78 → 209 ms |               99 → 99 |        963 → 888 ms |

O catálogo antecipou o LCP mobile em 571 ms. O detalhe teve 218 ms a mais de LCP e 131 ms a mais de bloqueio de thread principal na rodada final. O JavaScript mobile transferido foi de aproximadamente 155 KiB na Home, 198 KiB no catálogo e 218 KiB no detalhe. O Lighthouse reconheceu a descoberta da imagem principal nas três páginas. A meta mobile de 90 ficou pendente no catálogo e nos detalhes.

O navegador usou a marca de 300 px no perfil mobile, com cerca de 19 KiB transferidos em vez dos 42 KiB observados na rodada anterior usando a versão de 540 px. O hero usa variantes WebP pré-geradas nas larguras de 480, 768 e 1.200 px. A variante escolhida teve cerca de 95 KiB transferidos. O detalhe separa o componente de mapa da lista cartográfica, e as fotos reutilizam uma declaração de larguras independente dos filtros. A consulta de sugestões mantém a renderização conjunta da ficha e da galeria para evitar conflitos de hidratação observados durante o teste com carregamento adiado.

Acessibilidade e boas práticas marcaram 100 nas seis medições, CLS ficou em zero e SEO marcou 69 com bloqueio de indexação ativo. O cadastro desktop ainda registrou uma mensagem de recuperação de renderização do Next.js em desenvolvimento e concluiu a jornada em um banco novo. As jornadas de inspeção no build de produção registraram zero erros de página.

Os relatórios brutos desta etapa ficam em `out/final-review/`. [Como o Lighthouse calcula a nota de desempenho](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring)

## Revisão para publicação

A análise dos relatórios da Etapa 11 mostrou TTFB de 928 ms na Home mobile, ante 36 ms na Etapa 10. O TBT subiu de 96 para 202 ms na Home e de 78 para 209 ms nos detalhes. O catálogo já havia melhorado o LCP. A trilha da Home também registrou oito requisições RSC para categorias antes de qualquer navegação. Os dados indicam custos diferentes por tela. A comparação entre rodadas isoladas não atribui toda a variação a uma única mudança.

Os links de categorias da Home agora solicitam o catálogo filtrado no clique. A rodada final registrou zero requisições RSC antecipadas para essas categorias na Home mobile. A navegação foi verificada em desktop e celular. [Prefetch de links do Next.js](https://nextjs.org/docs/app/api-reference/components/link#prefetch)

| Tela     | Nota mobile, Etapa 11 → revisão |       LCP mobile | TBT mobile na revisão | Nota desktop na revisão |
| -------- | ------------------------------: | ---------------: | --------------------: | ----------------------: |
| Home     |                         83 → 87 | 4.039 → 3.870 ms |                127 ms |                     100 |
| Catálogo |                         89 → 85 | 3.436 → 4.296 ms |                 66 ms |                      99 |
| Detalhe  |                         85 → 88 | 3.926 → 3.795 ms |                 86 ms |                      99 |

Lighthouse 12.8.2 com configuração simulada mobile de 412 × 823, configuração desktop padrão do Lighthouse, proxy HTTPS local, build de produção e PostgreSQL temporário com dados fictícios. Acessibilidade e boas práticas marcaram 100 nas seis medições, com CLS zero e SEO 69 sob bloqueio de indexação. O LCP mobile do catálogo aumentou apesar da queda do TBT. A pontuação e os tempos são amostras do laboratório. Os relatórios brutos estão em `out/github-readiness/`.
