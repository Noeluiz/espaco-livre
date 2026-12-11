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
      emphasis: true,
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

export function DashboardView({
  data,
  current,
  previous,
}: {
  data: Dashboard;
  current: ReportPeriod;
  previous: ReportPeriod;
}) {
  return (
    <>
      <p className="mt-4 mb-3 text-sm leading-snug text-ui-muted">
        <strong className="text-ui-fg">
          {displayDay(current.start)} a {displayDay(current.end)}
        </strong>
        {' · '}Anterior de {displayDay(previous.start)} a{' '}
        {displayDay(previous.end)}
      </p>
      <section
        aria-label="Indicadores do painel"
        className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 xl:grid-cols-4"
      >
        {metricData(data).map(
          ({ label, value, comparison, icon: Icon, emphasis }) => (
            <Card
              as="article"
              key={label}
              className={
                'grid min-w-0 content-start gap-1.5 !p-3.5 sm:!p-4 ' +
                (emphasis ? 'bg-ui-subtle' : '')
              }
            >
              <h2 className="flex min-w-0 items-start gap-1.5 text-xs leading-tight font-semibold text-ui-muted sm:text-sm">
                <Icon
                  className="size-4 shrink-0 text-ui-primary"
                  aria-hidden="true"
                />
                {label}
              </h2>
              <p className="text-[clamp(1rem,2.2vw,1.65rem)] leading-tight font-bold tracking-tight wrap-anywhere text-ui-fg tabular-nums">
                {value}
              </p>
              <p className="text-[0.65rem] leading-tight text-ui-muted">
                {comparison ? (
                  <>
                    <strong className="font-semibold text-ui-primary">
                      {comparison}
                    </strong>{' '}
                    vs. anterior
                  </>
                ) : label === 'Espaços ativos' ? (
                  'Posição atual'
                ) : (
                  'Conforme horas disponíveis'
                )}
              </p>
            </Card>
          ),
        )}
      </section>
      <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
        <FinancialChart series={data.series} />
        <StatusChart statuses={data.current.statuses} />
      </div>
      <div className="mt-5 grid items-start gap-4 lg:grid-cols-2">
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
