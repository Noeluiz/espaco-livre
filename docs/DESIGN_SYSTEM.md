# Design system

A Etapa 9 usa Inter nos controles e no painel, e Georgia nos títulos editoriais do catálogo. O verde escuro ancora a navegação e as ações principais. O acento claro distingue a seção administrativa atual, com texto e `aria-current`. As superfícies de destaque identificam grupos como saldo, recebimento ou estado de confirmação. O componente `DateInput` apresenta DD/MM/AAAA com teclado numérico, mensagem associada e envio do dia civil em ISO. [Revisão visual](VISUAL_REFINEMENT.md)

Os calendários de reserva usam uma grade de sete colunas, botões de dia com rótulos completos e diferenciação adicional de ocupação por traço, texto ou marcadores da legenda. A seleção usa `aria-pressed`. O calendário público aceita setas dentro do mês. Formulários e confirmações reutilizam `Dialog`, com Escape e retorno de foco. [Reservas e disponibilidade](BOOKING_MANAGEMENT.md)

O painel financeiro usa cards de valores com unidades e comparação textual, cores de status acompanhadas de rótulos e um gráfico com tabela acessível. A lista apresenta os mesmos dados em desktop e mobile. Os lançamentos e estornos reutilizam controles do Design System. [Gestão financeira](FINANCIAL_MANAGEMENT.md)

A Etapa 2 prepara os componentes que poderão ser usados tanto no catálogo público quanto no painel do proprietário. A referência inicial é a página de alta fidelidade, em especial o botão primário e as superfícies do dashboard. As cores e proporções foram adaptadas para a demonstração e continuam abertas a refinamento. Componentes locais no Figma · Dashboard no Figma

## Executar a demonstração

Execute `npm run dev` e abra [http://127.0.0.1:3003/design-system](http://127.0.0.1:3003/design-system). Fora do modo de desenvolvimento, a rota responde com 404 por padrão. Para testar o build localmente, defina `DESIGN_SYSTEM_PREVIEW=1` no ambiente do servidor antes de iniciar `npm run start`. A página indica o ambiente e usa dados fictícios.

## Tokens

Edite `src/app/tokens.css` para mudar a identidade. Os tokens `--ds-*` são propriedades CSS organizadas por função. O bloco `@theme inline` as conecta a classes Tailwind como `bg-ui-primary`, `font-ui`, `rounded-ui-control` e `shadow-ui-overlay`.

| Função                        | Token                                                            | Valor inicial                                                       |
| ----------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------- |
| Ação principal                | `--ds-primary`                                                   | `#1B513B`                                                           |
| Texto secundário              | `--ds-fg-muted`                                                  | `#4E6257`                                                           |
| Fundo da página               | `--ds-background`                                                | `#F6F7F3`                                                           |
| Texto principal               | `--ds-fg`                                                        | `#192D24`                                                           |
| Editorial e navegação         | `--ds-paper`, `--ds-accent`, `--ds-nav`                          | `#F7F4EB`, `#E1EDC6`, `#142F25`                                     |
| Superfície                    | `--ds-surface`                                                   | `#FFFFFF`                                                           |
| Tipografia                    | `--ds-font`, `--ds-text-*`, `--ds-tracking-heading`              | Família Inter Variable, escala de tamanhos e espaçamento de títulos |
| Espaçamento e alvo interativo | `--ds-space`, `--ds-target-size`                                 | Base de 4 px e alvos de 44 px nos botões e na navegação             |
| Bordas, raios, sombras e foco | `--ds-border-*`, `--ds-radius-*`, `--ds-shadow-*`, `--ds-focus*` | Escalas por função                                                  |
| Estados semânticos            | `--ds-success`, `--ds-warning`, `--ds-danger`, `--ds-info`       | Cores de texto e fundo dedicadas                                    |

O teste `tests/unit/design-tokens.test.ts` verifica contraste mínimo de 4,5:1 para texto normal e 3:1 para as combinações de contorno e foco cobertas. Em alterações futuras, confira também o componente no navegador com seus estados reais. [Critérios WCAG para contraste](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Catálogo

| Componentes                                        | Uso                                                                                                                                                                         |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`, `IconButton`                             | Ações com variantes primária, secundária, contorno, discreta e destrutiva. Há três tamanhos, foco visível, estado desabilitado e carregamento. `IconButton` requer `label`. |
| `Input`, `Textarea`, `Select`, `Checkbox`, `Label` | Campos nativos com props HTML, estados de erro e sucesso, rótulo associado e suporte a descrições.                                                                          |
| `Badge`, `Alert`                                   | Status e mensagens com texto e cores semânticas. Use `announce` para mudanças que precisem de anúncio por tecnologia assistiva.                                             |
| `Skeleton`, `Spinner`, `EmptyState`                | Carregamento, placeholder visual e ausência de dados. Passe um `label` a um spinner autônomo.                                                                               |
| `Dialog`, `DropdownMenu`                           | Sobreposições com abertura por teclado, foco gerenciado, Escape e retorno do foco ao gatilho. O `Dialog` tem uma opção de largura para galerias de fotos.                   |
| `Table`, `Pagination`                              | Tabela HTML com legenda e rolagem interna quando necessário. A paginação recebe o número atual e um callback para mudar de página.                                          |
| `Avatar`, `Separator`                              | Identificação visual com iniciais como alternativa à imagem e divisão temática de conteúdo.                                                                                 |
| `Card`, `Container`, `PageHeader`                  | Superfícies, limites de largura e cabeçalhos de página reutilizáveis.                                                                                                       |

## Composição e dependências

A página monta o conteúdo estático no servidor. Os módulos com Radix e o avatar com fallback de imagem usam componentes de cliente. Os exemplos montam paginação e menu dentro do cliente, onde ficam os eventos e o estado. Use `Button` e `IconButton` como gatilhos do Radix para preservar a referência e as propriedades do elemento nativo.

- `lucide-react` reúne ícones consistentes. Ações sem texto recebem um nome acessível e ícones decorativos ficam ocultos de leitores de tela.
- `@fontsource-variable/inter` entrega arquivos de fonte locais. O build utiliza os arquivos do pacote e a demonstração aplica a fonte no seu próprio layout.
- `@radix-ui/react-dialog` e `@radix-ui/react-dropdown-menu` fornecem semântica, foco e teclado para as duas sobreposições. Os estilos pertencem ao EspaçoLivre. [Radix Primitives](https://www.radix-ui.com/primitives)

Associe `Label` e campo pelo `htmlFor` e pelo `id`. Para uma mensagem de validação, use `state="error"` no controle e vincule seu texto por `aria-describedby`. Preserve a ordem natural de tabulação. Aplique o foco visível e prefira texto além da cor para comunicar estado.

## Validação da entrega

Os testes unitários cobrem variantes, campos, feedback e contraste dos tokens. A suíte de navegação verifica a página inicial e a demonstração em Chromium desktop e mobile. Na paginação, os controles de avanço e retorno usam `aria-disabled` nos limites e deixam a ação indisponível sem tirar o foco do usuário. O teste de teclado chega à última página, confere o foco e tenta avançar novamente.

A revisão visual verifica os componentes e sobreposições em 1440 px e 390 px, com uma verificação adicional de largura em 320 px. As capturas locais ficam em `out/design-system-review/`, que é ignorado pelo Git. O build foi verificado com a prévia habilitada e com a configuração padrão de produção.
