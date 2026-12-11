# Catálogo público

A página inicial usa uma composição editorial com fotografia de demonstração e a busca reunida em uma faixa. Catálogo, galeria e detalhes repetem a mesma hierarquia de localização, capacidade e diária. Os detalhes mantêm disponibilidade, comodidades e regras de utilização acessíveis em tela estreita.

As prévias de fotos oferecem variantes WebP em 480, 768 e 1200 px, evitando redimensionar o arquivo original no navegador. As variantes permanecem sujeitas à consulta da publicação do espaço. O cache em memória reaproveita a recodificação por chave de arquivo, e as respostas continuam privadas e sem cache HTTP. A galeria ampliada lê a imagem original normalizada.

A Home em `/` busca por localização, categoria e capacidade e encaminha a seleção para `/espacos`. Ela apresenta os destaques do banco, atalhos de categoria, uma explicação da plataforma e acesso à área administrativa. O catálogo independente combina busca por nome ou localização, cidade, UF, categoria, capacidade mínima, faixa em reais, comodidades e três ordens. Os filtros ativos podem ser removidos individualmente pela URL. O resultado mostra somente espaços ativos. As páginas de detalhes usam slugs estáveis e únicos do cadastro.

Na Etapa 7, a página de detalhes passa a consultar a disponibilidade do espaço e pode receber solicitações pendentes. O painel mostra o total estimado e o calendário revela apenas os dias ocupados. A confirmação depende do proprietário. [Reservas e disponibilidade](BOOKING_MANAGEMENT.md)

A composição segue os fluxos de descoberta, cards e detalhes do projeto. As referências externas orientaram a hierarquia do hero, da galeria e da exploração por mapa. Home e catálogo no Figma · Detalhes no Figma · Fluxos no Miro

## Consultas e filtros

As páginas são Server Components. `src/features/catalog/queries.ts` compõe os predicados Drizzle e projeta somente as colunas públicas. A consulta de lista faz a contagem e busca até nove registros na mesma leitura consistente. Ordenação por nome ou preço usa o slug para desempate. Trocar a visualização, paginar ou voltar de um detalhe conserva a seleção na URL. No detalhe, a consulta de semelhantes retorna até três espaços ativos da categoria normalizada ou da mesma cidade e UF, prioriza a categoria e exclui o espaço em exibição.

Os parâmetros são `q`, `cidade`, `uf`, `categoria`, `convidados`, `min`, `max`, `comodidade` (repetível), `ordem`, `pagina` e `vista`. `filters.ts` valida e serializa o contrato. Busca por nome/cidade ignora diferença de maiúsculas e acentos comuns, com escapes para o padrão literal. A faixa inclui os limites e ordena os extremos se vierem invertidos. A seleção de várias comodidades exige todos os vínculos.

O cadastro administrativo mantém categoria como texto livre. O catálogo trata termos equivalentes de chácaras, salões, sítios, espaços ao ar livre, casamentos e locais corporativos como grupos de filtro. Rótulos livres continuam aparecendo no detalhe. O formulário sugere somente grupos com espaços ativos correspondentes. Os índices parciais da migration `0004` apoiam localização e preço entre ativos. Buscas por trecho e ordenação por nome normalizado ainda podem exigir varredura. Reavalie com planos de consulta, tráfego e volume reais.

## Mapa e visibilidade

O **Leaflet 1.9.4** (BSD-2-Clause) é carregado no navegador ao abrir o mapa. A vista de mapa busca até 36 pontos correspondentes aos filtros, com prioridade para os cards localizáveis da página atual. A mesma leitura consistente carrega um registro adicional para indicar quando o limite foi atingido. Os cards continuam paginados em grupos de até nove. Cada ponto selecionado pode ser aberto na prévia flutuante, inclusive quando pertence a outra página. O seletor de espaços oferece acesso por teclado a pontos próximos ou fora da área visível. O mapa acompanha a lista na rolagem de desktop e as opções Lista e Mapa continuam disponíveis no mobile. [Referência do Leaflet](https://leafletjs.com/reference.html)

`public/maps/brasil.geojson` reúne os 27 polígonos de UFs da camada _Admin 1 – States, Provinces_ e uma seleção de cidades de _Populated Places Simple_, ambas Natural Earth 1:10m. `public/maps/rodovias.geojson` acrescenta 163 trechos generalizados de rodovias principais da camada _Roads_ 5.0.0. A seleção usa a classe `Major Highway`, recorta os trechos pelos polígonos brasileiros da base e arredonda os vértices a três casas decimais. A camada ocupa cerca de 43 KB antes da compressão HTTP e fica visível nos zooms com rótulos de cidades. Ambas as camadas são de domínio público e têm crédito na interface. Os pontos e a lista continuam operando se a base falhar. Uma falha isolada no arquivo de rodovias deixa o mapa regional disponível. [Dados originais](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/) · [Termos do Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)

Os tiles públicos do OpenStreetMap exigem atribuição, envio de `Referer` e respeito às regras de cache e capacidade, com disponibilidade por melhor esforço. O serviço CARTO requer uma chave mesmo na modalidade gratuita e limita o uso. Nesta etapa a aplicação serve toda a cartografia localmente para dispensar credenciais e requisições do visitante a terceiros. A base apresenta cidades, limites e rodovias principais em escala regional. Ruas, roteamento e geocodificação seguem fora do produto. [Política de tiles do OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) · [Termos da CARTO](https://carto.com/legal/basemap-terms/)

O proprietário escolhe publicar um ponto aproximado no formulário. O servidor descarta a precisão original após arredondar as coordenadas para décimos de grau. O banco exige os dois valores juntos e dentro dos intervalos. Desmarcar limpa os dois campos. Espaços ativos sem ponto aparecem na lista, sem marcador. Cidade e UF são públicas. O endereço continua restrito ao painel. Os pontos do seed indicam as regiões de locais fictícios.

## Fotos, SEO e segurança

A rota `/api/catalogo/espacos/[slug]/fotos/[id]` valida os identificadores e exige em cada requisição o vínculo da foto com um espaço ativo. Ela devolve WebP com `Cache-Control: private, no-store, max-age=0` e `nosniff`. Os componentes usam URLs da aplicação e desabilitam o cache do otimizador de imagens nessa mídia. O hero estático usa `sizes` adaptado à coluna e pré-carregamento da foto principal. Cards e galeria reservam a proporção e carregam fotos secundárias sob demanda. A galeria usa foto única panorâmica ou mosaico com miniaturas distintas, conforme os arquivos do espaço. O diálogo amplo permite ampliar e navegar com as setas, fechar com Escape e devolver o foco ao controle de origem. Fotografias de demonstração recebem identificação na interface.

Desativar um espaço o remove de novas consultas de detalhes, listas e fotos. A aplicação não consegue recolher bytes já entregues ou cópias salvas pelo visitante. O armazenamento administrativo e seus endpoints continuam protegidos por sessão e titularidade. O DTO público exclui identificador do dono, contatos, reservas, valores internos, endereço e chaves de arquivo.

As rotas têm títulos e descrições. O detalhe usa metadados do espaço ativo. A instalação local mantém `noindex` e `nofollow`. Em uma futura publicação, configure a origem canônica e revise indexação, armazenamento de objetos, invalidação de mídia e observabilidade do mapa antes de ativá-los.

## Seed e validação

Execute `npm run db:migrate` e `npm run db:seed`. A demonstração contém doze espaços fictícios, dez ativos e dois inativos, distribuídos pelas contas existentes. A primeira execução completa os pontos demonstrativos dos exemplos previstos e vincula piscina à Chácara Exemplo Serra. Reexecuções preservam edições. As fotos originais da Etapa 5 foram preservadas e as novas foram geradas para o projeto com ImageGen. Os pedidos descrevem uma chácara brasileira para o hero, sítio colonial com pomar, pavilhão de casamento, salão corporativo e pérgola de eventos ao ar livre. [Foto do hero](../public/catalog/hero.webp) · [Fotos demonstrativas](../src/features/spaces/demo)

As dez capas públicas são distintas. As fotos adicionais mostram um salão envidraçado em Valinhos, um salão de montanha em Petrópolis, uma casa entre araucárias em Monte Verde e um quintal de eventos em Curitiba. Uma foto de um pátio sob um ipê identifica o exemplo inativo e permanece no armazenamento servido pelas rotas controladas.

As suítes usam PostgreSQL real e isolado para verificar filtros compostos, faixas, visibilidade, mídia, coordenadas, sugestões e o limite do mapa. Os testes em Chromium desktop e mobile exercitam a distinção entre Home e catálogo, busca, remoção de filtros, galeria, persistência da URL, interação entre mapa e cards, seleção além da página atual e falha da cartografia.

Na investigação da Etapa 6.1, o processo Next.js da raiz do projeto na porta `3003` respondeu separadamente com HTTP 200 em `/` e `/espacos`, sem cabeçalho de redirecionamento. O roteamento usa `src/app/page.tsx` e `src/app/espacos/page.tsx`, com o logotipo apontando para `/`. O relato anterior não foi reproduzido, então a causa histórica permaneceu indeterminada. Abra diretamente `http://127.0.0.1:3003/` para iniciar a revisão. As capturas desktop e mobile ficam em `out/catalog-refinement/`, pasta ignorada pelo Git.
