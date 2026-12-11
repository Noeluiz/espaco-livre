# Catálogo público

A home em `/` busca por localização, categoria e capacidade e encaminha a seleção para `/espacos`. O catálogo combina busca por nome ou localização, cidade, UF, categoria, capacidade mínima, faixa em reais, comodidades e três ordens. O resultado mostra somente espaços ativos. As páginas de detalhes usam slugs estáveis e únicos do cadastro. A galeria apresenta todas as fotos com texto alternativo e ampliação navegável por teclado.

A composição segue os fluxos de descoberta, cards e detalhes do projeto. As referências externas orientaram a hierarquia do hero, da galeria e da exploração por mapa. Home e catálogo no Figma · Detalhes no Figma · Fluxos no Miro

## Consultas e filtros

As páginas são Server Components. `src/features/catalog/queries.ts` compõe os predicados Drizzle e projeta somente as colunas públicas. A consulta de lista faz a contagem e busca até nove registros na mesma leitura consistente. Ordenação por nome ou preço usa o slug para desempate. Os marcadores correspondem aos registros com ponto público da **página atual**. Trocar a visualização, paginar ou voltar de um detalhe conserva a seleção na URL.

Os parâmetros são `q`, `cidade`, `uf`, `categoria`, `convidados`, `min`, `max`, `comodidade` (repetível), `ordem`, `pagina` e `vista`. `filters.ts` valida e serializa o contrato. Busca por nome/cidade ignora diferença de maiúsculas e acentos comuns, com escapes para o padrão literal. A faixa inclui os limites e ordena os extremos se vierem invertidos. A seleção de várias comodidades exige todos os vínculos.

O cadastro administrativo mantém categoria como texto livre. O catálogo trata termos equivalentes de chácaras, salões, sítios, espaços ao ar livre, casamentos e locais corporativos como grupos de filtro. Rótulos livres continuam aparecendo no detalhe. O formulário sugere somente grupos com espaços ativos correspondentes. Os índices parciais da migration `0004` apoiam localização e preço entre ativos. Buscas por trecho e ordenação por nome normalizado ainda podem exigir varredura. Reavalie com planos de consulta, tráfego e volume reais.

## Mapa e visibilidade

Foi escolhido **Leaflet 1.9.4** (BSD-2-Clause). O carregamento ocorre no navegador quando se abre o mapa. React Leaflet v5 acrescentaria um adaptador de componentes e contexto sobre Leaflet. MapLibre GL JS é uma opção para renderização vetorial em escala maior, com WebGL e gerenciamento de estilos e fontes. O mapa atual usa GeoJSON local e nove registros por página, cenário atendido diretamente pelo Leaflet. [Leaflet](https://leafletjs.com/download.html) · [React Leaflet](https://react-leaflet.js.org/docs/api-map/) · [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/)

`public/maps/brasil.geojson` deriva dos 27 polígonos de UFs de _Admin 1 – States, Provinces_ e de uma seleção de cidades da camada _Populated Places Simple_, ambas Natural Earth 1:10m. Os limites foram recortados para o Brasil e simplificados. Os dados são de domínio público e a interface credita a fonte. O navegador não envia buscas ou coordenadas a serviços externos. Se o GeoJSON local falhar, os pontos e a lista continuam operando. Se o mapa falhar, a lista permanece utilizável. A base oferece contexto regional. Ruas, roteamento e geocodificação ficam fora deste mapa. [Dados originais](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/) · [Termos do Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)

O proprietário escolhe publicar um ponto aproximado no formulário. O servidor descarta a precisão original após arredondar as coordenadas para décimos de grau. O banco exige os dois valores juntos e dentro dos intervalos. Desmarcar limpa os dois campos. Espaços ativos sem ponto aparecem na lista, sem marcador. Cidade e UF são públicas. O endereço continua restrito ao painel. Os pontos do seed indicam as regiões de locais fictícios.

## Fotos, SEO e segurança

A rota `/api/catalogo/espacos/[slug]/fotos/[id]` valida os identificadores e exige em cada requisição o vínculo da foto com um espaço ativo. Ela devolve WebP com `Cache-Control: private, no-store, max-age=0` e `nosniff`. Os componentes usam URLs da aplicação e desabilitam o cache do otimizador de imagens nessa mídia. A foto do hero é um asset estático independente. Imagens da galeria aparecem com proporções reservadas, carregamento sob demanda e tratamento para arquivo indisponível.

Desativar um espaço o remove de novas consultas de detalhes, listas e fotos. A aplicação não consegue recolher bytes já entregues ou cópias salvas pelo visitante. O armazenamento administrativo e seus endpoints continuam protegidos por sessão e titularidade. O DTO público exclui identificador do dono, contatos, reservas, valores internos, endereço e chaves de arquivo.

As rotas têm títulos e descrições. O detalhe usa metadados do espaço ativo. A instalação local mantém `noindex` e `nofollow`. Em uma futura publicação, configure a origem canônica e revise indexação, armazenamento de objetos, invalidação de mídia e observabilidade do mapa antes de ativá-los.

## Seed e validação

Execute `npm run db:migrate` e `npm run db:seed`. A demonstração contém doze espaços fictícios, dez ativos e dois inativos, distribuídos pelas contas existentes. A primeira execução completa os pontos demonstrativos dos exemplos previstos e vincula piscina à Chácara Exemplo Serra. Reexecuções preservam edições. As fotos originais da Etapa 5 foram preservadas e as novas foram geradas para o projeto com ImageGen. Os pedidos descrevem uma chácara brasileira para o hero, sítio colonial com pomar, pavilhão de casamento, salão corporativo e pérgola de eventos ao ar livre. [Foto do hero](../public/catalog/hero.webp) · [Fotos demonstrativas](../src/features/spaces/demo)

As dez capas públicas são distintas. As fotos adicionais mostram um salão envidraçado em Valinhos, um salão de montanha em Petrópolis, uma casa entre araucárias em Monte Verde e um quintal de eventos em Curitiba. Uma foto de um pátio sob um ipê identifica o exemplo inativo e permanece no armazenamento servido pelas rotas controladas.

As suítes usam PostgreSQL real e isolado para verificar filtros compostos, faixas, visibilidade, mídia e coordenadas. Os testes em Chromium desktop e mobile exercitam busca, galeria, persistência da URL, interação entre mapa e cards e falha da cartografia.
