import {
  Activity,
  ArrowDownToLine,
  ArrowRight,
  Building2,
  CalendarCheck,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { Badge, EmptyState } from '@/components/ui/feedback';
import { Card } from '@/components/ui/layout';
import { displayDay } from '@/features/bookings/dates';
import { BookingBadge } from '@/features/bookings/ui/status';
import { formatSpacePrice } from '@/features/spaces/schema';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import type { Dashboard } from '../dashboard';
import { formatInstant, type ReportPeriod } from '../contracts';
import { FinancialChart, StatusChart } from './charts';

const percent = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const integer = new Intl.NumberFormat('pt-BR');
const signed = (delta: number, format: (value: number) => string) =>
  (delta > 0 ? '+' : delta < 0 ? '−' : '') + format(Math.abs(delta));

function metricData({ current, previous }: Dashboard) {
  return [
    {
      label: 'Receita recebida',
      value: formatSpacePrice(current.received),
      comparison: signed(
        current.received - previous.received,
        formatSpacePrice,
      ),
      icon: Wallet,
      tone: 'receipt',
    },
    {
      label: 'Receita prevista',
      value: formatSpacePrice(current.expected),
      comparison: signed(
        current.expected - previous.expected,
        formatSpacePrice,
      ),
      icon: CircleDollarSign,
    },
    {
      label: 'Pagamentos pendentes',
      value: formatSpacePrice(current.balance),
      comparison: signed(current.balance - previous.balance, formatSpacePrice),
      icon: ArrowDownToLine,
      tone: 'balance',
    },
    {
      label: 'Reservas confirmadas',
      value: integer.format(current.statuses.confirmed),
      comparison: signed(
        current.statuses.confirmed - previous.statuses.confirmed,
        integer.format,
      ),
      icon: CalendarCheck,
    },
    {
      label: 'Aguardando aprovação',
      value: integer.format(current.statuses.pending),
      comparison: signed(
        current.statuses.pending - previous.statuses.pending,
        integer.format,
      ),
      icon: Clock3,
    },
    {
      label: 'Espaços ativos',
      value: integer.format(current.active),
      icon: Building2,
    },
    {
      label: 'Taxa de ocupação',
      value:
        current.occupancy === null
          ? '—'
          : percent.format(current.occupancy) + '%',
      comparison:
        current.occupancy !== null && previous.occupancy !== null
          ? signed(current.occupancy - previous.occupancy, percent.format) +
            ' p.p.'
          : undefined,
      icon: Activity,
    },
  ];
}

function MetricCards({
  metrics,
  money,
}: {
  metrics: ReturnType<typeof metricData>;
  money?: boolean;
}) {
  return (
    <div
      className={
        money
          ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3'
          : 'grid grid-cols-2 gap-2.5 md:grid-cols-4'
      }
    >
      {metrics.map(({ label, value, comparison, icon: Icon, tone }) => (
        <Card
          as="article"
          key={label}
          className={
            'grid min-w-0 content-start gap-1.5 !p-3.5 sm:!p-4 ' +
            (tone === 'receipt'
              ? 'col-span-2 !border-ui-nav !bg-ui-nav text-white sm:col-span-1'
              : tone === 'balance'
                ? '!bg-ui-warning-bg'
                : '')
          }
        >
          <h3 className="flex min-w-0 items-center gap-2 text-xs leading-tight font-semibold sm:text-sm">
            <span
              className={
                tone === 'receipt'
                  ? 'grid size-7 shrink-0 place-items-center rounded-md bg-white/12 text-ui-accent'
                  : 'grid size-7 shrink-0 place-items-center rounded-md bg-ui-subtle text-ui-primary'
              }
            >
              <Icon className="size-4" aria-hidden="true" />
            </span>
            {label}
          </h3>
          <p
            className={
              money
                ? 'text-[clamp(1.375rem,2.35vw,2.2rem)] leading-tight font-bold tracking-ui-heading wrap-anywhere tabular-nums'
                : 'text-xl leading-tight font-bold tracking-tight tabular-nums'
            }
          >
            {value}
          </p>
          <p
            className={
              'text-xs leading-snug ' +
              (tone === 'receipt'
                ? 'text-ui-on-primary-muted'
                : 'text-ui-muted')
            }
          >
            {comparison ? (
              <>
                <strong className="font-semibold">{comparison}</strong> vs.
                anterior
              </>
            ) : label === 'Espaços ativos' ? (
              'Posição atual'
            ) : (
              'Conforme horas disponíveis'
            )}
          </p>
        </Card>
      ))}
    </div>
  );
}

export function DashboardView({
  data,
  current,
  previous,
}: {
  data: Dashboard;
  current: ReportPeriod;
  previous: ReportPeriod;
}) {
  const metrics = metricData(data);
  return (
    <>
      <section aria-label="Indicadores do painel" className="mt-6 grid gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <h2 className="text-lg font-bold tracking-tight">
            Resultado do período
          </h2>
          <p className="text-xs leading-relaxed text-ui-muted">
            <strong className="text-ui-fg">
              {displayDay(current.start)} a {displayDay(current.end)}
            </strong>
            {' · Anterior de '}
            {displayDay(previous.start)} a {displayDay(previous.end)}
          </p>
        </div>
        <MetricCards metrics={metrics.slice(0, 3)} money />
        <MetricCards metrics={metrics.slice(3)} />
        <details className="rounded-ui-control">
          <summary className="ui-focus min-h-8 cursor-pointer rounded-sm py-1.5 text-xs font-semibold text-ui-primary">
            Como os valores são calculados
          </summary>
          <p className="max-w-prose text-sm leading-6 text-ui-muted">
            A receita recebida segue as datas dos recebimentos e dos estornos. A
            previsão e o saldo pendente seguem o início das reservas confirmadas
            e concluídas. O saldo desconta os pagamentos líquidos já registrados
            para essas reservas.
          </p>
        </details>
      </section>
      <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <FinancialChart series={data.series} />
        <StatusChart statuses={data.current.statuses} />
      </div>
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Card>
          <h2 className="text-lg font-bold tracking-tight">
            Próximas reservas
          </h2>
          {data.upcoming.length ? (
            <ul className="mt-3 divide-y divide-ui-border">
              {data.upcoming.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-start justify-between gap-2 py-3"
                >
                  <div className="min-w-0">
                    <Link
                      prefetch={false}
                      href={'/admin/reservas/' + row.id}
                      className="ui-focus rounded-sm text-sm font-semibold wrap-anywhere hover:underline"
                    >
                      {row.customer}
                    </Link>
                    <p className="mt-0.5 text-xs wrap-anywhere text-ui-muted">
                      {row.space} · {formatInstant(row.starts_at)}
                    </p>
                  </div>
                  <BookingBadge status={row.status} />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-3"
              title="Nenhuma próxima reserva"
              description="As reservas futuras do período aparecerão aqui."
            />
          )}
        </Card>
        <Card>
          <h2 className="text-lg font-bold tracking-tight">
            Atividades recentes
          </h2>
          {data.activities.length ? (
            <ul className="mt-3 divide-y divide-ui-border">
              {data.activities.map((row) => (
                <li
                  key={row.kind + row.event_id}
                  className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <Link
                      prefetch={false}
                      href={
                        '/admin/' +
                        (row.kind === 'status' ? 'reservas/' : 'financeiro/') +
                        row.id
                      }
                      className="ui-focus rounded-sm font-semibold wrap-anywhere hover:underline"
                    >
                      {row.customer}
                    </Link>
                    <p className="mt-0.5 text-xs text-ui-muted">
                      {formatInstant(row.happened)}
                    </p>
                  </div>
                  {row.status ? (
                    <BookingBadge status={row.status} />
                  ) : (
                    <Badge
                      tone={row.kind === 'receipt' ? 'success' : 'neutral'}
                    >
                      {row.kind === 'receipt' ? 'Recebimento' : 'Estorno'} ·{' '}
                      {formatSpacePrice(Math.abs(row.cents ?? 0))}
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              className="mt-3"
              title="Nenhuma atividade no período"
              description="Alterações de reservas e movimentações aparecerão aqui."
            />
          )}
        </Card>
      </div>
      <nav className="mt-5 flex flex-wrap gap-2" aria-label="Atalhos do painel">
        <SpaceLink href="/admin/reservas" kind="text">
          Ver reservas <ArrowRight aria-hidden="true" className="size-4" />
        </SpaceLink>
        <SpaceLink href="/admin/calendario" kind="text">
          <CalendarDays aria-hidden="true" className="size-4" /> Calendário
        </SpaceLink>
        <SpaceLink href="/admin/financeiro" kind="text">
          <Wallet aria-hidden="true" className="size-4" /> Financeiro
        </SpaceLink>
      </nav>
    </>
  );
}
