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

## Para preparar as próximas etapas

Estude transações, concorrência e restrições no PostgreSQL. Imagine um proprietário com duas sessões abertas que confirmam solicitações para o mesmo espaço e horário ao mesmo tempo. Também vale praticar modelagem de períodos, validação de entradas e verificação de permissões no servidor.
