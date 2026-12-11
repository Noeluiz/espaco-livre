import { ArrowLeft, Receipt } from 'lucide-react';
import { notFound } from 'next/navigation';
import { Badge, EmptyState } from '@/components/ui/feedback';
import { Card } from '@/components/ui/layout';
import { displayDay, localToday } from '@/features/bookings/dates';
import { ReservationReference } from '@/features/bookings/ui/reservation-reference';
import {
  financeId,
  formatInstant,
  methods,
  reportZone,
} from '@/features/finance/contracts';
import { financialReservation } from '@/features/finance/ledger';
import { FinanceBadge } from '@/features/finance/ui/finance-list';
import {
  FinancialActions,
  PaymentDialog,
} from '@/features/finance/ui/payment-dialog';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import { formatSpacePrice } from '@/features/spaces/schema';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { getDatabase } from '@/server/db';
import { AdminFrame } from '../../admin-frame';

export const metadata = { title: 'Financeiro da reserva · EspaçoLivre' };
export default async function ReservationFinance({
  params,
}: PageProps<'/admin/financeiro/[id]'>) {
  const owner = await requireSpaceOwner();
  const id = financeId.safeParse((await params).id);
  if (!id.success) notFound();
  const reservation = await financialReservation(
    getDatabase(),
    owner.id,
    id.data,
  );
  if (!reservation) notFound();
  const today = localToday(reportZone);
  const values = [
    ['Valor acordado', reservation.agreed, ''],
    [
      'Recebido líquido',
      reservation.received,
      '!bg-ui-success-bg !border-ui-success/25 text-ui-success',
    ],
    [
      'Saldo restante',
      reservation.balance,
      '!bg-ui-warning-bg !border-ui-warning/20 text-ui-warning',
    ],
  ] as const;
  return (
    <AdminFrame section="finance">
      <SpaceLink href="/admin/financeiro" kind="text" className="-ml-3 mb-3">
        <ArrowLeft className="size-4" aria-hidden="true" /> Voltar ao financeiro
      </SpaceLink>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-[clamp(1.65rem,3.5vw,2.2rem)] leading-tight font-bold tracking-ui-heading">
            Financeiro da reserva
          </h1>
          <p className="mt-1 text-sm wrap-anywhere text-ui-muted">
            {reservation.name} · {reservation.space}
          </p>
          <div className="mt-2">
            <ReservationReference id={reservation.id} />
          </div>
        </div>
        <FinanceBadge situation={reservation.situation} />
      </header>
      <dl className="mt-5 grid gap-3 sm:grid-cols-3">
        {values.map(([label, value, tone]) => (
          <Card key={label} className={'!p-4 ' + tone}>
            <dt className="text-sm font-semibold">{label}</dt>
            <dd className="mt-1 text-xl font-bold tracking-tight wrap-anywhere tabular-nums">
              {formatSpacePrice(value)}
            </dd>
          </Card>
        ))}
      </dl>
      <FinancialActions>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <PaymentDialog
            id={id.data}
            balance={reservation.balance}
            today={today}
          />
          <SpaceLink href={'/admin/reservas/' + id.data} kind="outline">
            Ver reserva
          </SpaceLink>
        </div>
        <section aria-labelledby="financial-history" className="mt-6">
          <h2
            id="financial-history"
            className="text-lg font-bold tracking-tight"
          >
            Histórico financeiro
          </h2>
          {reservation.entries.length ? (
            <ol className="mt-3 grid gap-3">
              {reservation.entries.map((entry) => (
                <li key={entry.id}>
                  <Card className="grid gap-3 !p-4">
                    <header className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="flex items-center gap-2 font-bold">
                          <Receipt
                            className="size-4 shrink-0 text-ui-primary"
                            aria-hidden="true"
                          />{' '}
                          {formatSpacePrice(entry.amountCents)} ·{' '}
                          {methods[entry.method]}
                        </h3>
                        <p className="mt-1 text-xs text-ui-muted">
                          Recebido em {displayDay(entry.day)}
                        </p>
                        <p className="mt-1 text-xs wrap-anywhere text-ui-muted">
                          Registrado em {formatInstant(entry.createdAt)}
                          {entry.recordedBy && ' por ' + entry.recordedBy}
                        </p>
                      </div>
                      {entry.reversedAt ? (
                        <Badge tone="danger">Estornado</Badge>
                      ) : (
                        <PaymentDialog
                          key={entry.id}
                          id={id.data}
                          balance={reservation.balance}
                          today={today}
                          reversal={{ id: entry.id, amount: entry.amountCents }}
                        />
                      )}
                    </header>
                    {entry.reference && (
                      <p className="text-sm wrap-anywhere text-ui-muted">
                        <strong>Referência</strong> · {entry.reference}
                      </p>
                    )}
                    {entry.notes && (
                      <p className="text-sm wrap-anywhere whitespace-pre-wrap text-ui-muted">
                        {entry.notes}
                      </p>
                    )}
                    {entry.reversedAt && (
                      <div className="rounded-ui-control border-l-3 border-ui-danger bg-ui-danger-bg p-3 text-ui-danger">
                        <p className="text-sm font-semibold">
                          Estorno de {formatSpacePrice(entry.amountCents)}
                        </p>
                        <p className="mt-1 text-sm wrap-anywhere whitespace-pre-wrap">
                          {entry.reason}
                        </p>
                        <p className="mt-1 text-xs wrap-anywhere text-ui-muted">
                          {formatInstant(entry.reversedAt)}
                          {entry.reversedBy && ' · ' + entry.reversedBy}
                        </p>
                      </div>
                    )}
                  </Card>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              className="mt-3"
              title="Nenhum pagamento registrado"
              description="Os recebimentos e os estornos desta reserva aparecerão aqui."
            />
          )}
        </section>
      </FinancialActions>
    </AdminFrame>
  );
}
