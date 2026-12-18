# Guia de estudos do EspaçoLivre

## Etapa 1 · Fundação

### React e Next.js

Um componente React é uma função que descreve a interface. Em `src/app/page.tsx`, `Home` retorna JSX com elementos semânticos como `main` e `h1`. O JSX permite escrever a estrutura da interface junto do código JavaScript ou TypeScript.

O App Router usa arquivos para definir rotas. O nome `page.tsx` indica a página de uma rota. Na raiz de `src/app`, ela corresponde ao endereço `/`. O `layout.tsx` envolve a página com o HTML básico, declara o idioma e configura os metadados do documento.

Em uma entrevista, explique que a página pode ser renderizada no servidor porque não precisa de estado nem de eventos do navegador. Ao construir, o Next.js consegue gerar antecipadamente o HTML de uma rota estática.

### TypeScript estrito

TypeScript verifica se os dados usados no código têm a forma esperada. O modo estrito torna essa checagem mais cuidadosa. Por exemplo, um resultado que pode ser `undefined` precisa ser tratado antes que o código acesse uma propriedade dele. No layout, `ReactNode` descreve o conteúdo que pode entrar em `children`.

Execute `npm run typecheck` depois de uma alteração de tipos. As verificações do TypeScript acontecem durante o desenvolvimento. A validação de dados recebidos por uma rota precisa existir também durante a execução quando essas rotas forem implementadas.

### Responsividade e acessibilidade

As classes do Tailwind começam com estilos para telas estreitas. Prefixos como `sm:` e `lg:` mudam o layout para telas a partir de determinadas larguras. Abra a página em uma tela estreita e depois em uma tela larga para acompanhar como a grade passa de uma para duas colunas.

O navegador usa `lang="pt-BR"` para indicar o idioma do documento. Um leitor de tela pode navegar pelo título principal e pela região `main`. A ilustração decorativa usa `aria-hidden="true"`, deixando a leitura focada no conteúdo.

### Lint, formatação e testes

O Prettier mantém o estilo de escrita do código. O ESLint identifica padrões problemáticos. O TypeScript analisa o uso dos tipos. Os testes verificam resultados observáveis.

O teste unitário renderiza `Home` em memória e verifica se o título e o estado aparecem. O teste de navegação abre `/` em um Chromium real e verifica a resposta, o conteúdo e a largura da página nos perfis desktop e mobile. Leia os arquivos em `tests/` e altere temporariamente o título para observar qual expectativa falha.

### Dependências, build e Git

`package.json` declara dependências e comandos. `package-lock.json` registra as versões resolvidas, incluindo dependências indiretas. `npm ci` instala a partir desse registro.

`npm run dev` serve a aplicação e reflete as alterações durante a edição. `npm run build` prepara os arquivos para produção. `npm run start` executa a versão compilada.

Um commit registra uma versão do conteúdo e sua mensagem no histórico local. O `.gitignore` indica o que deve ficar de fora do rastreamento inicial, como dependências instaladas, arquivos de ambiente e saídas geradas.

## Etapa 2 · Componentes e identidade visual

Um componente React recebe um objeto de **props**. As props são as opções informadas por quem usa o componente. Em `src/components/ui/button.tsx`, `variant` muda a aparência e `loading` bloqueia a ação durante uma operação. TypeScript limita as variantes aos nomes que o componente conhece.

`children` é a prop que recebe o conteúdo entre as tags. Em `<Button variant="outline">Editar espaço</Button>`, `variant` recebe `"outline"` e `children` recebe `Editar espaço`. Um componente como `Card` recebe outros componentes em `children`, o que permite usar a mesma superfície para um resumo de reserva ou para um indicador do painel.

Uma **variante** oferece formas diferentes de usar o mesmo componente. Em `Badge`, por exemplo, `tone="warning"` define a combinação de cores e o conteúdo continua sob controle de quem chama. Essa divisão permite trocar `Pendente` por outro texto mantendo o mesmo padrão visual.

Um **design token** dá nome a uma decisão visual. Em `src/app/tokens.css`, `--ds-primary` guarda o verde da ação principal. O Tailwind compila as classes encontradas no código em CSS. A configuração `@theme inline` liga esse token à classe `bg-ui-primary`. Assim, uma edição no token muda todos os locais que usam essa cor.

Um **Server Component** monta a interface no servidor. A rota em `src/app/design-system/page.tsx` usa esse padrão e verifica o ambiente antes de renderizar. Um **Client Component** leva código ao navegador para tratar estado e eventos. Em `examples.tsx`, `useState` guarda a página da tabela e o texto do menu. Componentes como `Button` e `Card` podem ser reutilizados nos dois contextos porque o estilo e a composição usam os recursos normais do React.

Acessibilidade começa com elementos HTML adequados. Um botão nativo já responde ao teclado. Uma ligação entre `Label` e `Input` dá nome ao campo. `aria-describedby` conecta uma explicação adicional e `aria-invalid` informa que há erro. No diálogo, verifique se o foco entra, permanece no painel e volta ao botão quando o diálogo fecha.

### Exercícios no VS Code

1. Em `src/app/design-system/page.tsx`, mude `variant="outline"` para `variant="secondary"` no botão **Editar espaço**. Salve, confira a aparência em `/design-system` e volte à variante original.
2. Experimente uma nova cor em `--ds-primary`. Observe os botões e rode `npm run test:unit` para verificar o contraste antes de voltar ao valor original.
3. Na demonstração, use Tab para chegar ao diálogo, Enter para abrir, Shift+Tab para verificar o ciclo de foco e Escape para fechar. Depois, repita a navegação com as setas no menu.
4. Em `src/app/design-system/examples.tsx`, altere o nome de um espaço fictício. Confira em qual página da tabela ele aparece e compare o resultado com o estado usado por `TableExample`.

## Etapa 3 · SQL e persistência

### Tabelas, chaves e relacionamentos

Um banco relacional organiza os dados em tabelas associadas por chaves. **SQL** é a linguagem que usamos para ler e alterar esses dados. A chave primária identifica uma linha, como `spaces.id`. A chave estrangeira garante a existência de uma linha associada. Por exemplo, `spaces.owner_id` aponta para `users.id`, de modo que um proprietário pode ter vários espaços. Chamamos esse vínculo de **1:N**.

Um espaço pode ter várias comodidades, e a mesma comodidade pode aparecer em vários espaços. Isso cria uma relação **N:N**. A tabela intermediária `space_amenities` tem duas chaves estrangeiras e usa a combinação delas como chave primária. Assim, o mesmo par não pode ser registrado duas vezes.

### Schema, ORM, migrations e seed

O **schema** descreve a estrutura do banco, incluindo tipos, tabelas, índices e restrições. Em `src/server/db/schema.ts`, os tipos TypeScript do Drizzle representam essa estrutura para o código. O **ORM** traduz as operações do código em SQL parametrizado e permite inferir tipos de entrada e saída. O PostgreSQL continua responsável pelas regras persistentes.

Uma **migration** é uma mudança de schema registrada em ordem. Neste projeto, a primeira cria as tabelas e a segunda instala a regra de sobreposição e os gatilhos. Um **seed** preenche a base com dados úteis para desenvolvimento. O arquivo `src/server/db/seed.ts` usa IDs fixos para que reexecutar o comando preserve registros existentes.

### Índices, restrições e concorrência

Um **índice** é uma estrutura que ajuda o banco a localizar dados. `reservations_space_status_start_idx`, por exemplo, serve às consultas por espaço, estado e data. Uma **constraint** recusa dados que violam uma regra. Exemplos do projeto incluem o check que exige `starts_at < ends_at` e a exclusão que impede ocupações sobrepostas no mesmo espaço.

Uma **transação** reúne mudanças que devem ser efetivadas juntas. Na confirmação, status, ocupação e histórico entram no mesmo commit. Um rollback desfaz os três. Se duas sessões consultarem a agenda antes de confirmar, ambas podem ver o horário livre. Entre a leitura e a gravação, uma delas pode ocupar o horário. Isso é uma **condição de corrida**. O teste de integração demonstra que a transação seguinte aguarda a primeira e recebe um conflito caso o período deixe de estar disponível.

A **validação da aplicação** produz mensagens de entrada úteis e, em um fluxo protegido, verifica quem tem permissão. A **integridade do banco** aplica as regras aos dados, inclusive quando usuários ou processos concorrentes chegam por caminhos diferentes. Neste projeto, a operação futura vai tratar o conflito retornado pelo PostgreSQL e apresentar uma mensagem compreensível.

### Consultas de estudo

Depois de iniciar e popular o banco de desenvolvimento, abra `npm run db:psql`. A primeira consulta reúne espaços e proprietários. A segunda conta solicitações por estado e a terceira apresenta a agenda no fuso local.

```sql
SELECT s.name AS espaco, u.name AS proprietario, s.price_cents
FROM spaces AS s
JOIN users AS u ON u.id = s.owner_id
ORDER BY s.name;

SELECT status, count(*) AS total
FROM reservations
GROUP BY status
ORDER BY status;

SELECT s.name, o.starts_at AT TIME ZONE 'America/Sao_Paulo' AS inicio_local,
       o.ends_at AT TIME ZONE 'America/Sao_Paulo' AS fim_local,
       CASE WHEN o.reservation_id IS NULL THEN 'bloqueio' ELSE 'reserva' END AS origem
FROM occupancies AS o
JOIN spaces AS s ON s.id = o.space_id
WHERE o.released_at IS NULL
ORDER BY o.starts_at;
```

Para praticar transações, consulte a ocupação da reserva fictícia de `convidado-b@example.test`, rode a alteração abaixo e consulte a ocupação antes e depois do `ROLLBACK`. A reserva volta ao estado anterior quando a transação é revertida. Faça o exercício no banco local de demonstração.

```sql
BEGIN;
UPDATE reservations SET status = 'cancelled'
WHERE customer_email = 'convidado-b@example.test' AND status = 'confirmed'
RETURNING id, status;
SELECT o.reservation_id
FROM occupancies AS o
JOIN reservations AS r ON r.id = o.reservation_id
WHERE r.customer_email = 'convidado-b@example.test';
ROLLBACK;
```

Compare esses comandos com `drizzle/0001_reservation_integrity.sql` e com os testes de concorrência. [Guia do banco](DATABASE.md) · [Diagrama do modelo](DATA_MODEL.md)

## Etapa 4 · Autenticação e segurança

### Identidade, permissão e sessão

**Autenticação** identifica quem está fazendo a requisição. **Autorização** verifica o que essa pessoa pode acessar. No portal, uma sessão válida identifica o proprietário, e a consulta em `owners.ts` filtra a reserva pelo dono do espaço. O identificador no endereço informa qual recurso foi pedido.

Uma **sessão** liga requisições sucessivas à mesma pessoa. O navegador guarda o token em um cookie HttpOnly, e o servidor consulta a sessão no PostgreSQL. No logout, o Better Auth revoga a sessão e limpa o cookie. `Secure` restringe o envio a HTTPS e `SameSite=Lax` limita o envio em parte dos acessos entre sites.

**Hashing** transforma a senha em um valor verificável com sal. O Better Auth delega à biblioteca Argon2id em `password.ts` para tornar cada tentativa custosa. **Criptografia** é reversível com a chave correta e tem outra finalidade. A senha fica como hash no banco. A origem, a senha fictícia de desenvolvimento e o segredo de sessão vêm de variáveis de ambiente.

### Validação e ameaças comuns

O schema Zod em `owner-credentials.ts` valida o e-mail normalizado e o tamanho da senha no servidor. Em `http.ts`, requisições de login e logout precisam vir da origem autorizada. Essa verificação ajuda a impedir **CSRF**, em que outro site tenta disparar uma ação usando os cookies do usuário. **XSS** ocorre quando um conteúdo controlado por alguém acaba executado como JavaScript no próprio site. Renderizar texto com os componentes React preserva o escape normal.

**IDOR** e **BOLA** descrevem acesso a um objeto por falta de autorização ao usar um identificador direto. Nos testes, o proprietário da Serra solicita o ID do Vale e recebe 404. O servidor limita a consulta pela sessão a cada requisição. Dados vindos do cliente servem como entrada. Os checks da interface melhoram a experiência, e a permissão é decidida no servidor.

**SQL Injection** aparece quando uma entrada é interpretada como parte da instrução SQL. Os operadores Drizzle usam parâmetros para os valores de proprietário, e-mail e identificador. **Rate limiting** limita tentativas em um período. O upsert em `rate-limit.ts` mantém contagens consistentes mesmo com requisições simultâneas.

O **princípio do menor privilégio** orienta a liberar apenas as operações indispensáveis. O portal consulta e revoga sessões próprias, e as rotas de leitura devolvem apenas os campos necessários. Em produção, o usuário do banco usado para aplicar migrations deve ser diferente do usuário que atende requisições.

### Exercícios no ambiente local

1. Abra `/admin` em uma janela privativa. Observe o redirecionamento, entre com uma conta fictícia e compare o que cada proprietário vê no painel.
2. Leia o teste de isolamento em `tests/auth-e2e/owner-auth.spec.ts`. Siga a consulta até `findOwnerReservation` e identifique de onde vem o filtro de titularidade.
3. Execute `npm run test:integration`. Compare os testes de sessão vencida e logout e acompanhe onde cada um altera a sessão no banco temporário.
4. Leia `rate-limit.ts` e localize a decisão de reiniciar a janela. Compare com o teste de tentativas concorrentes para entender por que o incremento é feito no PostgreSQL.

[Fluxo de autenticação](AUTHENTICATION.md) · [Política de segurança](SECURITY.md)

## Etapa 5 · Gestão de espaços

### Do formulário ao banco

**CRUD** reúne as operações de criar, ler, editar e excluir. Em EspaçoLivre, o serviço `saveManagedSpace` cria e edita. A leitura vai de `listManagedSpaces` até `getManagedSpace`. O espaço pode ser desativado para conservar reservas e histórico. A exclusão de uma foto é uma operação separada do ciclo de vida do espaço.

No **formulário controlado** em `space-form.tsx`, o estado do React fornece o `value` e cada `onChange` atualiza o campo correspondente. Observe a função passada a `setValues`: ela lê o estado anterior e cria um objeto novo. O arquivo de uma prévia vive no estado até o envio, e a URL temporária é liberada quando a foto sai da galeria.

O **Server Component** da página usa a sessão e lê o PostgreSQL para montar o conteúdo. O **Client Component** fica responsável pelas interações do formulário. Uma **Server Action** seria uma função executada no servidor, invocada pelo formulário ou por um componente. Esta implementação usa **Route Handlers**, que expõem métodos HTTP explícitos e permitem testar separadamente contratos, códigos e cabeçalhos.

### Validação, mídia e relações

`spaceInput` em `schema.ts` valida o mesmo contrato nos dois ambientes. O tipo de entrada mantém capacidade e preço como texto enquanto a pessoa digita. O tipo de saída usa inteiros e converte a escrita pt-BR em centavos. Erros conhecidos recebem códigos HTTP e mensagens de campo. A UI trata um erro de revisão de forma diferente do sucesso, preservando os valores na tela.

O **upload** combina o JSON e os arquivos com `FormData`. Cada foto nova tem um identificador temporário para associar a prévia à parte binária. A área do servidor valida tamanho, assinatura e conteúdo antes de gerar um WebP. A transação registra a ordem e o texto alternativo, e o adaptador guarda o arquivo.

A relação **muitos para muitos** entre espaços e comodidades usa a tabela `space_amenities`. Ao marcar “Piscina” em dois espaços, ambos referenciam a mesma comodidade. Cada par de UUIDs representa um vínculo independente.

### Consultas e autorização de escrita

O filtro de proprietário faz parte da condição SQL. A busca por nome e o status usam a mesma condição para contar e listar os resultados. O cálculo de deslocamento é `(página - 1) × tamanho`. Ordenar por nome e UUID evita mudanças de posição quando dois espaços têm o mesmo nome. A URL permite recarregar uma busca sem perder filtros.

A interface reúne dados e apresenta respostas. O Route Handler valida sessão, origem e formato. O serviço confirma a titularidade, bloqueia a linha durante a edição e usa uma transação para persistir dados e relações. Um identificador de espaço enviado pelo navegador indica o alvo da operação. A sessão fornece a permissão.

### Exercícios no ambiente local

1. Passe `850,39`, `0` e `850,399` por `priceInReais.safeParse`. Confira o resultado e trace o caminho até `spaces.priceCents`.
2. Siga uma caixa de comodidade no formulário e encontre o par escrito em `space_amenities`. Remova a associação e confira que a comodidade continua aparecendo no catálogo do formulário.
3. Monte uma busca ativa e siga `spaceFilters`, `listManagedSpaces` e `spaceListUrl`. Execute o teste da paginação e explique por que o caractere `%` vindo do usuário é escapado.
4. Abra o mesmo espaço em duas abas e salve uma alteração em cada. Leia o teste de edição concorrente, veja o código `409` e localize a linha que compara as revisões.
5. Leia o teste de rollback dos metadados. Identifique em que ordem o arquivo, a associação e o commit são gravados. Compare os resultados de leitura com uma operação bem-sucedida.
6. Rode o teste de isolamento entre as contas fictícias. Acompanhe qual condição protege o `PATCH` e como a consulta de imagem confirma o vínculo entre espaço, foto e proprietário.

[Fluxos de espaços, contratos e armazenamento](SPACE_MANAGEMENT.md)

## Etapa 6 · Catálogo público e mapa

### URL, consulta e paginação

`catalogFilters` transforma o texto da URL em um objeto tipado. `catalogQuery` faz o caminho de volta com `URLSearchParams`, inclusive quando existem várias ocorrências de `comodidade`. Guardar a seleção na URL permite recarregar, compartilhar e voltar de um detalhe sem perder o contexto.

Em `browseCatalog`, cada filtro opcional acrescenta uma condição tipada à consulta SQL. A função sempre inclui a condição de espaço ativo. O nome e a localização usam texto normalizado de busca. A combinação de comodidades exige todos os vínculos solicitados. A contagem e a página usam a mesma transação de leitura. O navegador recebe somente os itens da página e os valores públicos usados pelo formulário.

### Coordenadas e estado sincronizado

Latitude e longitude descrevem posições geográficas. O formulário valida os dois campos e conserva décimos de grau. A interface deixa o proprietário autorizar o ponto aproximado separadamente da ativação do espaço. O mapa apresenta a região sobre os polígonos do Natural Earth. Um espaço sem coordenadas continua na lista.

O catálogo e os detalhes consultam o banco em Server Components. O Leaflet depende do DOM e é carregado no cliente conforme a visualização. Em `MapResults`, o slug selecionado é o estado compartilhado entre marcador, card e prévia. Clicar num marcador ou no botão do card atualiza o mesmo valor.

### SEO, imagens e acessibilidade

Os metadados de detalhes usam o título e a descrição do espaço ativo. Em desenvolvimento, `noindex` mantém a intenção de revisão local. A imagem do hero é uma apresentação do produto. As fotos do catálogo usam URLs próprias e dimensões reservadas para manter o layout estável, e o navegador só carrega as imagens mais abaixo quando precisa delas.

Um endpoint público ainda tem regras de autorização. O Route Handler consulta atividade, vínculo da foto e identificador, e usa `no-store` para que novas solicitações respeitem a desativação. A galeria usa um diálogo com retorno de foco ao botão que o abriu. Os marcadores são botões com rótulos próprios, e o catálogo mantém uma visualização em lista.

### Exercícios no código do projeto

1. Monte uma busca com duas comodidades. Use `URLSearchParams.getAll` para recuperar os dois valores e explique onde a consulta exige a presença de ambos.
2. Abra a segunda página, entre num detalhe e volte ao catálogo. Siga `catalogQuery` para descobrir por que a ordenação continua aplicada.
3. Digite latitude `-22,91234` e longitude `-47.05432` na validação local. Confira os inteiros calculados e como eles voltam ao formato decimal para o Leaflet.
4. Selecione o mesmo espaço pelo mapa e pelo card. Localize a variável de estado compartilhada e veja como ela altera o botão e a prévia.
5. Leia o teste que desativa um espaço com uma foto. Compare como a página e o endpoint deixam de responder ao visitante.
6. Abra a galeria com o teclado, troque a foto e pressione Escape. Observe onde o foco retorna. Compare os metadados do catálogo e de um detalhe nas ferramentas do navegador.

[Arquitetura e operação do catálogo](PUBLIC_CATALOG.md)

## Etapa 6.1 · Experiência pública

### CSS Grid e posicionamento fixo durante a rolagem

No hero, `grid-template-columns` organiza texto e foto acima do breakpoint médio. A galeria define a proporção da foto principal e usa as linhas e colunas remanescentes para fotos secundárias. `minmax(0, …)` permite encolher as colunas e acomodar o conteúdo na largura disponível. No mapa, `position: sticky` prende a coluna ao topo visível enquanto os cards rolam. O limite do grid continua determinando quando a coluna pode sair de cena. A altura baseada em `dvh` acompanha o espaço disponível e reserva lugar para a atribuição e o seletor.

### Imagens responsivas e desempenho

`sizes` informa ao navegador a largura prevista da foto estática do hero em cada tela. Ele pode então escolher um arquivo menor entre as variantes do Next.js. `aspect-ratio` reserva espaço antes do carregamento. O hero é prioritário, e a maior parte dos cards e miniaturas carrega conforme entra na área de interesse. A mídia dos espaços passa pelo endpoint com verificação de publicação e sem cache compartilhado. O diálogo amplia uma foto por vez e preserva o enquadramento inteiro com `object-fit: contain`.

### Leaflet, cartografia e acessibilidade

O Leaflet converte latitude e longitude em posições na tela. Os rótulos de preço próximos podem ganhar pequenos deslocamentos em pixels com traços de referência, preservando a posição geográfica aproximada de origem. A base e as rodovias principais são GeoJSON locais. A leitura dos pontos usa os mesmos filtros da lista, fecha o limite em 36 e conserva os pontos da página atual. O slug selecionado liga marcador, card, seletor nativo e prévia. Os estados ativos dos controles usam atributos ARIA e a galeria restaura o foco ao fechar.

Para acompanhar no navegador, mude o tamanho da janela entre desktop, tablet e mobile. Confira a largura da imagem escolhida na aba Rede, percorra os filtros e a galeria com Tab e setas e role os resultados no modo Mapa. Compare a seleção de um ponto de outra página com o card da página atual. [Catálogo público](PUBLIC_CATALOG.md) · [Referência do Leaflet](https://leafletjs.com/reference.html)

## Etapa 7 · Reservas e disponibilidade

### Datas civis, fusos e estado do calendário

Uma data civil representa um dia no calendário de um local. Compare `2032-01-01T01:00:00Z` em São Paulo e Tóquio com `localToday`. Em `addDays`, a representação UTC serve à aritmética de dias civis. `localMidnight` faz a conversão definitiva no PostgreSQL com o fuso do espaço. O último dia visível é inclusivo e a persistência usa o começo do dia seguinte como limite exclusivo.

`CalendarGrid` calcula o deslocamento da primeira semana e recebe a função que apresenta cada dia. `BookingPanel` mantém o dia de origem e o fim selecionado, deriva as diárias e volta a consultar o servidor. Os botões permitem navegação por teclado e anunciam as datas selecionadas. O estado do formulário tem uma chave só para o mesmo conteúdo enviado, o que permite tratar reenvios após falha de rede.

### Validação, privacidade e idempotência

O mesmo schema Zod informa erros no formulário e valida o JSON no Route Handler. O servidor consulta novamente o espaço, a capacidade, as ocupações e o preço. Uma chave repetida retorna o recibo original e a chave única do PostgreSQL resolve a disputa entre requisições concorrentes. Na busca administrativa, o nome é enviado no corpo da requisição e as consultas filtram pela titularidade. Compare esse fluxo com o DTO mínimo da disponibilidade. [Reservas e disponibilidade](BOOKING_MANAGEMENT.md)

### Máquina de estados, transações e concorrência

As transições expressam os caminhos válidos entre pendente, confirmada e estados terminais. Gatilhos aplicam o mesmo contrato no banco, gravam o histórico e sincronizam a ocupação. A exclusão GiST impede sobreposição entre duas reservas ou entre reserva e bloqueio. Os testes abrem conexões independentes, disputam o mesmo espaço e verificam o resultado nas três tabelas. O Playwright valida os contratos pelo navegador em desktop e mobile. [Restrições de intervalo no PostgreSQL](https://www.postgresql.org/docs/18/rangetypes.html)

### Exercícios no EspaçoLivre

1. Selecione o último dia de um mês e o primeiro do seguinte. Compare o resumo de diárias com o início e o fim gravados na base fictícia.
2. Siga `bookingInput` do formulário ao Route Handler. Localize como o servidor trata um valor enviado pelo visitante e onde consulta o preço verdadeiro.
3. Rode o teste de confirmação concorrente e identifique em qual operação a restrição GiST arbitra as transações.
4. Compare o histórico antes e depois da confirmação, do cancelamento e do rollback. Consulte a resposta pública e observe os campos que ela contém.
5. Percorra os dias e abra o formulário com o teclado. Execute o teste E2E e acompanhe como a asserção verifica a mudança de estado.

Pesquisas sugeridas no YouTube incluem **datas civis e fuso horário com Intl DateTimeFormat**, **calendário acessível em React**, **validação de formulário com Zod**, **máquina de estados de reservas**, **transações concorrentes e exclusion constraint PostgreSQL**, **idempotência em APIs HTTP** e **testes E2E com Playwright e PostgreSQL**.

## Etapa 8 · Dashboard e gestão financeira

### Indicadores e agregações SQL

`SUM` agrega valores e `COUNT` conta registros. `FILTER` aplica uma condição a uma agregação, e `COALESCE` transforma o resultado vazio de uma soma em zero. Na consulta do painel, acompanhe como essas funções calculam receitas e contagens por status no mesmo conjunto de reservas. O gráfico agrupa eventos por semana ou mês. A tabela expõe os valores de cada grupo e separa receita recebida de receita prevista.

### Períodos, ocupação e integridade monetária

Os filtros convertem datas civis em um intervalo de instantes com fim exclusivo. A comparação desloca o início e o fim pelo número de dias. Na ocupação, `least` e `greatest` recortam reservas e bloqueios aos limites desse intervalo. Os pagamentos usam centavos inteiros. O saldo desconta apenas recebimentos vigentes e o movimento de estorno entra no caixa com sinal negativo em sua própria data.

### Transações, concorrência e idempotência

As operações bloqueiam a linha da reserva antes de consultar o saldo. Duas conexões que tentam gastar o mesmo saldo passam pelo bloqueio em sequência. O teste de integração disputa o saldo pelo serviço e pela regra no PostgreSQL. A chave de idempotência permite reprocessar o mesmo conteúdo após perda de resposta. O estorno conserva os dados originais, registra o motivo e recompõe o saldo. [Gestão financeira](FINANCIAL_MANAGEMENT.md)

### CSV seguro e exercícios

CSV depende de delimitadores, escapamento e codificação. Campos de texto que começam como fórmula exigem tratamento adicional antes da exportação. Compare o arquivo com a lista filtrada e conte quantas páginas fazem parte do resultado.

1. Compare um recebimento de hoje com uma reserva do próximo mês. Explique em qual período aparece cada indicador.
2. Encontre a transação de pagamento e a regra no PostgreSQL que bloqueia um valor superior ao saldo. Reexecute a disputa com duas conexões.
3. Registre um parcial, complete o saldo e estorne uma das parcelas na base fictícia. Compare o histórico, o caixa líquido e o saldo.
4. Filtre um único espaço, compare a ocupação com e sem um bloqueio manual e verifique os valores do gráfico pela tabela usando o teclado.
5. Leia o teste de CSV com aspas e caracteres de fórmula. Compare a saída com os dados originais e identifique quais células são numéricas.

## Etapa 9 · Refinamento visual e experiência do usuário

### Tokens, composição e layout

Associe tokens semânticos à intenção do componente. O mesmo verde pode ter funções diferentes em um fundo de navegação, botão principal e indicador de seleção. Use composição para agrupar o cabeçalho, controles, feedback e conteúdo, sem vincular a interface às consultas do banco. Grid organiza as regiões do painel e as colunas da lista. Flexbox mantém alinhados ícones, ações e textos que podem quebrar a linha.

### Acessibilidade, datas e estados

Percorra formulários e modais pelo teclado. Observe ordem de tabulação, foco devolvido ao acionador, labels, nomes acessíveis, mensagens anunciadas e contraste. Compare o estado vazio, o carregamento, a falha e a confirmação com a mesma estrutura de informação. Nos campos de data, separe dia civil, representação brasileira e instantes com fuso. Teste um navegador em inglês salvando a mesma data de um navegador em português.

### Visualização de dados e cartografia

Compare a escala e a legenda do gráfico com os mesmos dados na tabela. Verifique que o sinal dos estornos continua visível tanto no eixo quanto no valor. No mapa, siga o ciclo do efeito desde a medição do elemento até a remoção de listeners, observador e requisições. Use o console e as interações repetidas para diferenciar falha da rede, interrupção de navegação e erro de desmontagem.

### Exercícios futuros e buscas para o YouTube

1. Ajuste um token semântico, calcule os contrastes sobre papel e verde escuro e refaça duas capturas. Busque `design tokens CSS Tailwind v4 tokens semânticos`.
2. Compare a mesma lista em 320 px e 1440 px com a fonte ampliada. Busque `CSS Grid minmax zero Flexbox min-width responsividade`.
3. Execute a jornada de login, filtros e estorno usando teclado e movimento reduzido. Busque `Playwright acessibilidade foco teclado WCAG 2.2 axe`.
4. Entregue a mesma data com teclado numérico, colagem ISO e navegador em inglês. Busque `JavaScript data civil ISO Intl DateTimeFormat pt-BR`.
5. Alterne o mapa, redimensione a tela e simule um arquivo GeoJSON indisponível. Busque `Leaflet React ResizeObserver invalidateSize cleanup`.
6. Compare uma captura desktop e outra mobile antes e depois de mudar o gráfico. Busque `Playwright visual regression toHaveScreenshot fixed test data CSS charts`.

## Etapa 10 · Segurança, desempenho e produção

### Segurança em camadas

O OWASP Top 10 ajuda a organizar riscos. A autenticação identifica o proprietário pela sessão, e a autorização exige que cada consulta use sua titularidade. IDOR ocorre quando o servidor aceita um identificador de objeto sem confirmar o acesso. XSS trata da execução de conteúdo no navegador, e CSRF trata do uso de uma sessão por uma origem externa. Observe como validação, consultas parametrizadas, política de scripts com nonce e validação de origem se complementam. O upload confirma assinatura, formato real, quantidade de pixels e recodifica. O limite por proprietário usa um contador atômico em uma janela de tempo. [Revisão de segurança](SECURITY.md)

### PostgreSQL, navegador e performance

Transações mantêm dados e histórico coerentes, e as constraints coordenam gravações concorrentes. Os índices de reservas, ocupações, pagamentos e posições de imagens permitem que o PostgreSQL localize as linhas candidatas com menos trabalho. Use `EXPLAIN (ANALYZE, BUFFERS)` em consultas de leitura e base representativa. Encontre um caso em que o planejador prefira a leitura sequencial.

Server Components fazem consultas e preparam HTML ou dados de navegação. Client Components hidratam interações como filtros, date picker e mapa. Compare o JavaScript transferido, LCP e CLS no laboratório, e interprete TBT como medida de bloqueio em teste sintético. Core Web Vitals de campo exigem amostras de usuários reais. O tamanho de imagem escolhido pelo navegador combina densidade, `sizes` e `srcset`. O cache de transformação é independente da autorização de leitura. [Desempenho](PERFORMANCE.md)

### Exercícios futuros e pesquisas no YouTube

1. Percorra uma rota privada até a condição SQL de titularidade e depois teste com outra conta fictícia. Busque `OWASP Top 10 IDOR autorização por objeto CSRF XSS`.
2. Compare dois nonces do HTML em um build local HTTPS e revise as origens da política. Busque `CSP nonce Next.js App Router produção segurança uploads`.
3. Execute os testes de disputa de reservas, exportação e pagamentos. Busque `PostgreSQL isolamento transações GiST EXPLAIN ANALYZE índices rate limiting`.
4. Compare a mesma página com Lighthouse em desktop e celular. Busque `Lighthouse LCP CLS TBT Core Web Vitals srcset cache`.
5. Percorra um modal pelo teclado, redimensione o mapa e verifique os eventos do navegador. Busque `Next.js Server Client Components hidratação Playwright acessibilidade regressão`.
6. Restaure uma cópia fictícia em banco e volume isolados. Busque `PostgreSQL pg_dump pg_restore backups migrations least privilege variáveis de ambiente`.

## Etapa 11 · Identidade oficial, privacidade e entrega

### Marca, imagens e metadados

Separe a marca visual do nome acessível do link. Compare as versões WebP em telas com densidades distintas e observe como `picture` seleciona o recurso. Favicons e Apple Touch Icons são convenções de arquivo no App Router. Open Graph descreve o compartilhamento, URL canônica indica o endereço preferido, `robots.txt` orienta rastreadores e `noindex` sinaliza que uma página deve ficar fora do índice. Veja onde a aplicação decide por cada um e teste com indexação desabilitada. [Guia de metadados do Next.js](https://nextjs.org/docs/app/getting-started/metadata-and-og-images)

### Privacidade e rastreabilidade

Mapeie cada campo até a tabela, finalidade, pessoa autorizada e prazo de retenção. Compare sessão essencial, cache HTTP, estado em memória, arquivo temporário e rastreador. Veja como a política explica a coleta sem atrelar o envio a um consentimento genérico. Revise o que muda no papel de cada agente quando o proprietário usa os dados para decidir e atender uma reserva. [Inventário de privacidade](PRIVACY.md)

### Recuperação e publicação responsável

Compare o `pg_dump` em formato custom com o `pg_restore` em uma base vazia. A referência no PostgreSQL e o arquivo precisam corresponder à mesma versão. Treine verificação de integridade com SHA-256 e descreva quais dados poderiam se perder em cada política de backup. Antes de publicar, use `git ls-files`, `git check-ignore -v` e `git log --all` para revisar conteúdo atual e metadados históricos. Estude como licenças de código, fotos, fontes e cartografia operam separadamente.

### Exercícios

1. Compare headers e cookies antes, durante e depois do login HTTPS em uma instância de teste. Confirme domínio, prazo, `HttpOnly`, `Secure` e `SameSite` no navegador.
2. Trace um pedido de acesso fictício até a reserva e indique quais informações omitiria para proteger terceiros. Busque `LGPD ANPD direitos do titular guia de cookies`.
3. Execute `npm run test:backup`, confira as contagens e compare tempos em outra máquina usando o mesmo volume de dados. Busque `RPO RTO PostgreSQL backup restore`.
4. Em uma build local, compare `srcset`, LCP e uso do mapa antes e depois de abrir sua seção. Rode Lighthouse sem outros testes concorrentes e registre versão, ambiente e configuração.
5. Execute `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run test:unit`, `npm run test:integration`, `npm run test:e2e`, `npm run test:e2e:auth` e `npm run build`. Compare o indicador do Next.js entre `dev` e `start`.

## Diagnóstico de autenticação no ambiente local

- **Origem e rede.** Protocolo, host e porta compõem a origem. `localhost` e `127.0.0.1` podem alcançar o mesmo computador, mas são hosts distintos. O IP da rede permite conexões de outros dispositivos se o processo escutar nessa interface. A política de mesma origem do navegador limita o acesso entre origens distintas. [Política de mesma origem](https://developer.mozilla.org/pt-BR/docs/Web/Security/Defenses/Same-origin_policy)
- **403, CSRF e origens confiáveis.** HTTP 403 informa que a requisição foi recusada. O EspaçoLivre valida a origem antes de ler as credenciais. O Better Auth recebe a mesma origem confiável. Esse controle ajuda a impedir CSRF, em que outro site tenta disparar uma operação usando as credenciais que o navegador associa à aplicação. Credencial incorreta retorna 401 e excesso de tentativas retorna 429. [Prevenção de CSRF da OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
- **Cookies e sessões.** O navegador apresenta o cookie de sessão nas requisições compatíveis com seu escopo. O servidor verifica no PostgreSQL se a sessão existe, está válida e pertence a um proprietário ativo. Compare a navegação após entrar, recarregar e sair sem copiar o valor do cookie.
- **WebSocket, HMR e hidratação.** O Next.js recebe eventos de mudança por WebSocket durante o desenvolvimento. O HMR aplica atualizações ao navegador, e o Fast Refresh tenta preservar o estado do React quando possível. Hidratação é a etapa em que o React assume a interface renderizada e conecta eventos como o envio do formulário. [Origens de desenvolvimento do Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins) · [Fast Refresh](https://nextjs.org/docs/architecture/fast-refresh)
- **Variáveis e portas.** Compare a porta em que o processo escuta com a origem de autenticação lida do ambiente. O script `dev` define host e porta na CLI. O Next.js abre seu servidor antes de carregar arquivos `.env` para o aplicativo. [CLI do Next.js](https://nextjs.org/docs/app/api-reference/cli/next#changing-the-default-port)

### Exercícios de autenticação e preparação para publicação

1. Use `npm run test:integration` para comparar uma origem exata, um hostname divergente, uma porta divergente e a ausência do cabeçalho `Origin`. Observe a diferença entre recusa de origem, credenciais inválidas e limite de tentativas.
2. Use `npm run test:e2e:auth` para acompanhar o formulário antes da hidratação, o login, a sessão após recarregar e a revogação no logout. Repita com cada proprietário e observe a restrição dos recursos da outra conta.
3. Abra o painel Network do navegador na origem oficial. Filtre WebSocket, altere um estilo local e acompanhe o evento de HMR e a atualização da página. Restaure o estilo ao terminar.
4. Antes de publicar, confronte `git ls-files` com `git check-ignore` e revise as referências alcançáveis no histórico. Compare metadados de autoria com a configuração atual de e-mail e identifique quais avisos se aplicam a cada recurso redistribuído. [Ativos e atribuições](ASSET_ATTRIBUTIONS.md)

### Datas nos testes de reserva

Um deslocamento fixo a partir de hoje pode cair sobre uma ocupação existente na demonstração. Consulte o calendário público para escolher datas disponíveis e preserve a asserção principal de cada cenário. No teste de conflito, as duas solicitações usam a mesma data livre e continuam disputando a confirmação.
