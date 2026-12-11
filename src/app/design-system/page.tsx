import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import {
  ArrowDown,
  Bell,
  Building2,
  Calendar,
  Check,
  CircleHelp,
  Command,
  Grid2X2,
  Layers3,
  MapPin,
  Palette,
  Plus,
  SlidersHorizontal,
  SquarePen,
  Table2,
  ToggleLeft,
  Trees,
  Type,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Button, IconButton } from '@/components/ui/button';
import { Alert, Badge, EmptyState } from '@/components/ui/feedback';
import { Checkbox, Input, Label, Select, Textarea } from '@/components/ui/form';
import { Card, Container, PageHeader, Separator } from '@/components/ui/layout';
import { Skeleton, Spinner } from '@/components/ui/loading';
import { InteractiveExamples, TableExample } from './examples';
import './design-system.css';

export const metadata: Metadata = {
  title: 'Design system · EspaçoLivre',
  robots: { index: false, follow: false },
};

const sections = [
  { id: 'identidade', label: 'Identidade visual', icon: Palette },
  { id: 'tipografia', label: 'Tipografia', icon: Type },
  { id: 'botoes', label: 'Botões', icon: ToggleLeft },
  { id: 'formularios', label: 'Formulários', icon: SquarePen },
  { id: 'status', label: 'Indicadores de status', icon: SlidersHorizontal },
  { id: 'cards', label: 'Cards', icon: Layers3 },
  { id: 'tabelas', label: 'Tabelas', icon: Table2 },
  { id: 'feedback', label: 'Feedback', icon: Bell },
  { id: 'interativos', label: 'Componentes interativos', icon: Command },
];

const swatches = [
  { name: 'Primário', token: '--ds-primary' },
  { name: 'Secundário', token: '--ds-fg-muted' },
  { name: 'Fundo', token: '--ds-background' },
  { name: 'Texto principal', token: '--ds-fg' },
];

function ShowcaseSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={id + '-titulo'} className="scroll-mt-6">
      <div className="mb-5">
        <h2
          id={id + '-titulo'}
          className="text-ui-heading leading-tight font-bold tracking-[-0.035em] text-ui-fg"
        >
          {title}
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ui-muted">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export default async function DesignSystemPage() {
  await connection();

  const isDevelopment = process.env.NODE_ENV === 'development';
  if (!isDevelopment && process.env.DESIGN_SYSTEM_PREVIEW !== '1') notFound();

  return (
    <div className="min-h-svh bg-ui-canvas font-ui text-ui-fg">
      <a
        href="#conteudo"
        className="ui-focus sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-3 focus:z-50 focus:rounded-ui-control focus:bg-ui-surface focus:px-4 focus:py-2"
      >
        Ir para o conteúdo
      </a>
      <header className="border-b border-ui-border bg-ui-surface">
        <div className="mx-auto flex min-h-17 max-w-[100rem] flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="ui-focus inline-flex min-h-ui-target items-center gap-2.5 rounded-ui-control text-base font-bold tracking-[-0.035em] text-ui-primary sm:text-lg"
          >
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-[8px] bg-ui-primary text-ui-on-primary"
            >
              <Building2 className="size-4" />
            </span>
            EspaçoLivre
          </Link>
          <Badge tone="success" dot>
            {isDevelopment ? 'Desenvolvimento' : 'Prévia de teste'}
          </Badge>
        </div>
      </header>
      <div className="mx-auto grid max-w-[100rem] lg:grid-cols-[14.75rem_minmax(0,1fr)]">
        <aside className="min-w-0 border-b border-ui-border bg-ui-surface lg:border-r lg:border-b-0">
          <nav
            aria-label="Seções do design system"
            className="design-nav flex gap-1 overflow-x-auto px-4 py-2 lg:sticky lg:top-4 lg:block lg:overflow-visible lg:px-4 lg:py-7"
          >
            <p className="mb-2 hidden px-3 text-xs font-semibold text-ui-muted lg:block">
              Nesta página
            </p>
            {sections.map(({ id, label, icon: Icon }) => (
              <a
                key={id}
                href={'#' + id}
                className="ui-focus flex min-h-ui-target shrink-0 items-center gap-2.5 rounded-ui-control px-2.5 text-sm font-medium whitespace-nowrap text-ui-muted hover:bg-ui-subtle hover:text-ui-primary lg:px-3"
              >
                <Icon
                  aria-hidden="true"
                  className="size-4 shrink-0 text-ui-primary"
                />
                {label}
              </a>
            ))}
          </nav>
        </aside>
        <main id="conteudo" tabIndex={-1} className="min-w-0 pb-16">
          <Container className="pt-5 sm:pt-8">
            <div className="design-hero relative grid min-h-72 items-center overflow-hidden rounded-ui-hero px-6 py-8 sm:px-9 sm:py-10 xl:grid-cols-[minmax(0,1fr)_17rem] xl:gap-8">
              <div className="design-hero-grid" aria-hidden="true" />
              <div
                className="design-hero-orbit -z-10 hidden xl:block"
                aria-hidden="true"
              />
              <div className="relative">
                <PageHeader
                  title="Design system"
                  description="Explore os estilos e componentes reutilizáveis para a gestão de espaços e reservas."
                  tone="inverted"
                />
                <a
                  href="#botoes"
                  className="mt-6 inline-flex min-h-ui-target items-center gap-2 rounded-ui-control bg-ui-surface px-4 text-sm font-semibold text-ui-primary hover:bg-ui-selected focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ui-on-primary"
                >
                  Explorar componentes
                  <ArrowDown aria-hidden="true" className="size-4" />
                </a>
              </div>
              <div
                aria-hidden="true"
                className="relative hidden items-center gap-3 rounded-ui-panel border border-ui-border bg-ui-surface p-4 shadow-ui-overlay xl:flex"
              >
                <div className="grid size-11 shrink-0 place-items-center rounded-ui-control bg-ui-subtle text-ui-primary">
                  <Calendar className="size-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Chácara Horizonte</p>
                  <p className="mt-0.5 text-xs text-ui-muted">19 de dezembro</p>
                </div>
                <Check className="ms-auto size-4 shrink-0 text-ui-success" />
              </div>
            </div>

            <div className="mt-9 space-y-ui-section sm:mt-10">
              <ShowcaseSection
                id="identidade"
                title="Identidade visual"
                description="A paleta de base conecta a área pública e o painel do proprietário."
              >
                <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  {swatches.map(({ name, token }) => (
                    <div
                      key={token}
                      className="rounded-ui-panel border border-ui-border bg-ui-surface p-2 shadow-ui-panel sm:p-2.5"
                    >
                      <div
                        aria-hidden="true"
                        className="h-16 rounded-ui-control border border-ui-border sm:h-19"
                        style={{ backgroundColor: 'var(' + token + ')' }}
                      />
                      <dt className="mt-2.5 px-1 text-sm font-semibold">
                        {name}
                      </dt>
                      <dd className="mt-0.5 mb-1 px-1 font-mono text-xs text-ui-muted">
                        {token}
                      </dd>
                    </div>
                  ))}
                </dl>
              </ShowcaseSection>

              <ShowcaseSection
                id="tipografia"
                title="Tipografia"
                description="Inter Variable é servida localmente e compartilhada pelos componentes."
              >
                <Card className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_10rem] sm:items-center">
                  <div>
                    <p className="text-3xl font-bold tracking-[-0.045em] sm:text-4xl">
                      Agenda de reservas
                    </p>
                    <p className="mt-3 text-lg font-semibold">
                      Disponibilidade do espaço
                    </p>
                    <p className="mt-1 text-sm leading-6 text-ui-muted">
                      Consulte as datas cadastradas para a Chácara Horizonte.
                    </p>
                  </div>
                  <p
                    aria-hidden="true"
                    className="hidden rounded-ui-control bg-ui-subtle py-4 text-center text-5xl font-semibold tracking-[-0.07em] text-ui-primary sm:block"
                  >
                    Aa
                  </p>
                </Card>
              </ShowcaseSection>

              <ShowcaseSection
                id="botoes"
                title="Botões"
                description="A hierarquia visual distingue a ação principal de ações complementares e destrutivas."
              >
                <Card>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button leadingIcon={<Plus />}>Nova reserva</Button>
                    <Button variant="secondary">Ver agenda</Button>
                    <Button variant="outline">Editar espaço</Button>
                    <Button variant="ghost">Voltar</Button>
                    <Button variant="danger">Cancelar reserva</Button>
                  </div>
                  <Separator className="my-5" />
                  <div className="flex flex-wrap items-center gap-3">
                    <Button size="sm" variant="outline">
                      Compacto
                    </Button>
                    <Button size="lg" variant="secondary">
                      Destaque
                    </Button>
                    <Button disabled>Indisponível</Button>
                    <Button loading>Salvando exemplo</Button>
                    <IconButton
                      icon={<Calendar />}
                      label="Calendário indisponível"
                      variant="outline"
                      disabled
                    />
                  </div>
                </Card>
              </ShowcaseSection>

              <ShowcaseSection
                id="formularios"
                title="Formulários"
                description="Campos nativos com rótulos associados, mensagens de apoio e estados de validação."
              >
                <Card className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                  <div className="grid content-start gap-1.5">
                    <Label htmlFor="nome-espaco">Nome do espaço</Label>
                    <Input
                      id="nome-espaco"
                      name="nome-espaco"
                      state="success"
                      aria-describedby="nome-espaco-status"
                      defaultValue="Chácara Horizonte"
                    />
                    <p
                      id="nome-espaco-status"
                      className="flex items-center gap-1.5 text-xs font-medium text-ui-success"
                    >
                      <Check aria-hidden="true" className="size-4" /> Nome
                      válido para este exemplo.
                    </p>
                  </div>
                  <div className="grid content-start gap-1.5">
                    <Label htmlFor="email-contato">E-mail para contato</Label>
                    <Input
                      id="email-contato"
                      type="email"
                      name="email-contato"
                      state="error"
                      aria-describedby="email-contato-erro"
                      defaultValue="contato@"
                    />
                    <p
                      id="email-contato-erro"
                      className="text-xs font-medium text-ui-danger"
                    >
                      Informe um e-mail completo.
                    </p>
                  </div>
                  <div className="grid content-start gap-1.5">
                    <Label htmlFor="tipo-espaco">Tipo de espaço</Label>
                    <Select
                      id="tipo-espaco"
                      name="tipo-espaco"
                      defaultValue="chacara"
                    >
                      <option value="chacara">Chácara</option>
                      <option value="salao">Salão de festas</option>
                      <option value="lazer">Área de lazer</option>
                    </Select>
                  </div>
                  <div className="grid content-start gap-1.5">
                    <Label htmlFor="codigo-espaco">Código interno</Label>
                    <Input id="codigo-espaco" defaultValue="EL-019" disabled />
                  </div>
                  <div className="grid gap-1.5 sm:col-span-2">
                    <Label htmlFor="observacoes">Observações</Label>
                    <Textarea
                      id="observacoes"
                      name="observacoes"
                      placeholder="Ex.: Acesso ao estacionamento pelo portão lateral."
                      rows={3}
                    />
                  </div>
                  <fieldset className="min-w-0 sm:col-span-2">
                    <legend className="text-sm font-semibold">
                      Preferências do exemplo
                    </legend>
                    <div className="flex flex-wrap gap-x-5">
                      <Label className="inline-flex min-h-ui-target cursor-pointer items-center gap-2.5">
                        <Checkbox defaultChecked name="avisos" /> Receber avisos
                        sobre reservas
                      </Label>
                      <Label className="inline-flex min-h-ui-target cursor-pointer items-center gap-2.5">
                        <Checkbox name="indisponiveis" /> Mostrar datas
                        indisponíveis
                      </Label>
                      <Label className="inline-flex min-h-ui-target items-center gap-2.5 text-ui-muted">
                        <Checkbox name="mensagens" disabled /> Enviar mensagens
                        automáticas
                      </Label>
                    </div>
                  </fieldset>
                </Card>
              </ShowcaseSection>

              <ShowcaseSection
                id="status"
                title="Indicadores de status"
                description="Cor e texto identificam o andamento de uma reserva. Avatares usam iniciais quando a foto está indisponível."
              >
                <Card className="flex flex-wrap items-center justify-between gap-5">
                  <div className="flex flex-wrap gap-2.5">
                    <Badge tone="success" dot>
                      Confirmada
                    </Badge>
                    <Badge tone="warning" dot>
                      Pendente
                    </Badge>
                    <Badge tone="danger" dot>
                      Cancelada
                    </Badge>
                    <Badge tone="info" dot>
                      Solicitada
                    </Badge>
                    <Badge dot>Rascunho</Badge>
                  </div>
                  <div
                    className="flex items-center gap-2"
                    role="group"
                    aria-label="Exemplos de avatar"
                  >
                    <Avatar name="Marina Castro" size="sm" />
                    <Avatar name="Renato Lima" />
                    <Avatar name="Bianca Alves" size="lg" />
                  </div>
                </Card>
              </ShowcaseSection>

              <ShowcaseSection
                id="cards"
                title="Cards"
                description="Superfícies para agrupar informações de um espaço ou os indicadores do painel."
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Card as="article">
                    <div className="flex items-start justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-11 place-items-center rounded-ui-control bg-ui-subtle text-ui-primary"
                      >
                        <Trees className="size-5" />
                      </span>
                      <Badge tone="success" dot>
                        Ativo
                      </Badge>
                    </div>
                    <h3 className="mt-4 text-lg font-bold tracking-tight">
                      Chácara Horizonte
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-ui-muted">
                      <MapPin aria-hidden="true" className="size-4" /> Atibaia,
                      SP · Até 80 pessoas
                    </p>
                  </Card>
                  <Card as="article" tone="muted">
                    <Grid2X2
                      aria-hidden="true"
                      className="size-5 text-ui-primary"
                    />
                    <p className="mt-3 text-sm font-medium text-ui-muted">
                      Reservas confirmadas
                    </p>
                    <p className="mt-1 text-4xl font-bold tracking-[-0.045em] text-ui-primary">
                      08
                    </p>
                    <p className="mt-1 text-sm text-ui-muted">
                      Dezembro · Chácara Horizonte
                    </p>
                  </Card>
                </div>
              </ShowcaseSection>

              <ShowcaseSection
                id="tabelas"
                title="Tabelas"
                description="Dados fictícios de reservas com cabeçalhos semânticos e paginação navegável."
              >
                <TableExample />
              </ShowcaseSection>

              <ShowcaseSection
                id="feedback"
                title="Feedback"
                description="Mensagens explicam o que aconteceu. Indicadores de carregamento e estados vazios mantêm o contexto."
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Alert tone="success" title="Reserva atualizada">
                    A alteração aparece no exemplo da agenda.
                  </Alert>
                  <Alert tone="warning" title="Horário em análise">
                    Revise a disponibilidade antes de confirmar.
                  </Alert>
                  <Alert tone="danger" title="Horário indisponível">
                    Selecione outro período de exemplo.
                  </Alert>
                  <Alert title="Horário local">
                    As datas são apresentadas no fuso do espaço.
                  </Alert>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <EmptyState
                    icon={<Calendar />}
                    title="Nenhuma reserva neste período"
                    description="Ao visualizar outro intervalo, as reservas correspondentes aparecem aqui."
                  />
                  <Card className="flex flex-col justify-center gap-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-ui-primary">
                      <Spinner label="Carregando reservas" />
                      <span aria-hidden="true">Carregando reservas</span>
                    </div>
                    <Skeleton className="max-w-44" />
                    <Skeleton className="max-w-64" />
                    <Skeleton className="max-w-36" />
                  </Card>
                </div>
              </ShowcaseSection>

              <ShowcaseSection
                id="interativos"
                title="Componentes interativos"
                description="Abra o diálogo e explore o menu com Tab, Enter, setas e Escape."
              >
                <InteractiveExamples />
              </ShowcaseSection>
            </div>
            <Separator className="mt-12 mb-4" />
            <p className="flex items-center gap-2 text-xs leading-5 text-ui-muted">
              <CircleHelp aria-hidden="true" className="size-4 shrink-0" />
              Os exemplos usam dados fictícios.
            </p>
          </Container>
        </main>
      </div>
    </div>
  );
}
