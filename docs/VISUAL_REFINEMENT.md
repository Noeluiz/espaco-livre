# Etapa 9 · Refinamento visual e experiência

## Identidade e interfaces

- A página inicial reserva a tipografia editorial aos títulos públicos. A fotografia marca o primeiro bloco, seguida da busca, categorias e espaços do banco. Os cards usam recorte consistente e preços tabulares. Fotos fictícias mantêm a identificação de demonstração.
- A navegação administrativa usa uma lateral no desktop e uma faixa compacta de cinco destinos no celular. O cabeçalho local identifica o contexto da página. A Visão geral agrupa resultados financeiros e indicadores operacionais, oferece os dados do gráfico em tabela e organiza os atalhos de espaços em duas colunas quando há largura. A gestão completa fica em Meus espaços.
- O Financeiro agrupa os valores por reserva no celular e reúne as linhas em uma lista compacta no desktop. O diálogo informa que o pagamento já foi recebido por fora do sistema. Estornar altera o controle contábil e mantém o registro original na auditoria. [Gestão financeira](FINANCIAL_MANAGEMENT.md)
- Formulários, mensagens, esqueletos e modais reutilizam o Design System. A apresentação das datas civis segue DD/MM/AAAA mesmo quando o navegador usa outra configuração regional. O envio mantém `AAAA-MM-DD`, sem conversão de fuso. O servidor mantém a validação canônica. [Formato do controle nativo de data](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date)

## Cartografia

No Leaflet 1.9, `invalidateSize` com `debounceMoveend` agenda um evento em 200 ms. Além disso, o término da animação de zoom tem um temporizador de 250 ms que pode executar depois que `remove` apaga o painel interno do mapa. A reprodução em Chromium alterna ampliar e ocultar logo após o redimensionamento. O zoom agora é imediato. O mapa mede a área visível antes de inicializar e agrupa redimensionamentos no próximo quadro. Na desmontagem, o efeito cancela o quadro e as requisições, desconecta o observador e retira os listeners próprios antes de destruir a instância. [Referência do Leaflet](https://leafletjs.com/reference.html)

O cliente monta a superfície quando o usuário abre o mapa. O Leaflet continua carregado sob demanda dentro do efeito. O catálogo preserva o carregamento progressivo de resultados com um esqueleto e usa um carregamento próprio para o mapa. O erro de destino de stream também aparece no servidor de desenvolvimento fora da vista cartográfica, durante navegações concorrentes e leituras HTTP. A aplicação mantém a lista navegável e a escolha do espaço quando a base cartográfica falha. O carregamento dos arquivos tem limite de oito segundos e continua usando os arquivos locais do Natural Earth com a atribuição anterior. [Catálogo público](PUBLIC_CATALOG.md)

A mensagem de stream vem do tratador genérico de erro do destino gravável no React Server Components distribuído pelo Next.js. A investigação confirmou o fallback do mapa e a ausência de erro de desmontagem no teste de navegação repetida. A causa específica do fechamento do transporte em desenvolvimento permanece aberta.

## Revisão local

As capturas usam dados fictícios em banco temporário. `out/visual-review/before/` e `out/visual-review/after/` guardam a versão anterior e a revisada em desktop e mobile. `out/visual-review/index.html` agrupa as capturas por tela. A revisão de acessibilidade inclui foco visível, navegação por teclado, semântica e rótulos, contraste dos pares de tokens e redução de movimento. A revisão local cobre comportamentos selecionados de WCAG 2.2 AA. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

A bateria final confirmou 61 testes unitários, 55 de integração e 48 E2E em Chromium desktop e mobile. O teste de datas usa navegador em inglês. O teste do mapa alterna redimensionamento, zoom e desmontagem e verifica erros do navegador. A revisão de largura cobre 320, 360, 390, 430, 768, 1024, 1280, 1440 e 1920 px.
