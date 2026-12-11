import { ArrowLeft } from 'lucide-react';
import { notFound } from 'next/navigation';
import { Card, PageHeader } from '@/components/ui/layout';
import { displayDay } from '@/features/bookings/dates';
import { ownerBooking } from '@/features/bookings/owner';
import { bookingId, statusLabels } from '@/features/bookings/schema';
import { BookingActions } from '@/features/bookings/ui/booking-actions';
import { ReservationReference } from '@/features/bookings/ui/reservation-reference';
import { BookingBadge } from '@/features/bookings/ui/status';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import { formatSpacePrice } from '@/features/spaces/schema';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { getDatabase } from '@/server/db';
import { AdminFrame } from '../../admin-frame';

export const metadata = { title: 'Detalhes da reserva · EspaçoLivre' };
const when = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Sao_Paulo',
});

export default async function BookingDetail({
  params,
}: PageProps<'/admin/reservas/[id]'>) {
  const owner = await requireSpaceOwner();
  const id = bookingId.safeParse((await params).id);
  if (!id.success) notFound();
  const reservation = await ownerBooking(getDatabase(), owner.id, id.data);
  if (!reservation) notFound();
  const values = [
    ['Espaço', reservation.space],
    ['Cliente', reservation.customerName],
    ['E-mail', reservation.email],
    ['Telefone', reservation.phone],
    [
      'Período',
      displayDay(reservation.start) +
        (reservation.start === reservation.end
          ? ''
          : ' a ' + displayDay(reservation.end)),
    ],
    ['Convidados', reservation.guests],
    ['Tipo de evento', reservation.eventType],
    ['Criada em', when.format(reservation.date)],
  ];
  return (
    <AdminFrame section="bookings">
      <SpaceLink href="/admin/reservas" kind="text" className="-ml-3 mb-4">
        <ArrowLeft className="size-4" aria-hidden="true" /> Voltar às reservas
      </SpaceLink>
      <PageHeader
        title="Detalhes da reserva"
        actions={
          <>
            <BookingBadge status={reservation.status} />
            <SpaceLink href={'/admin/financeiro/' + reservation.id}>
              Financeiro da reserva
            </SpaceLink>
          </>
        }
      />
      <div className="mt-2">
        <ReservationReference id={reservation.id} />
      </div>
      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="text-xl font-bold tracking-tight">
            Dados da solicitação
          </h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            {values.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-sm text-ui-muted">{label}</dt>
                <dd className="mt-1 font-semibold wrap-anywhere">
                  {value ?? 'Não informado'}
                </dd>
              </div>
            ))}
          </dl>
          {reservation.notes && (
            <div className="mt-5 border-t border-ui-border pt-4">
              <h3 className="font-semibold">Observações</h3>
              <p className="mt-1 text-sm wrap-anywhere whitespace-pre-wrap text-ui-muted">
                {reservation.notes}
              </p>
            </div>
          )}
        </Card>
        <div className="grid gap-5">
          <Card>
            <h2 className="text-base font-semibold">Valor acordado</h2>
            <p className="mt-1 text-2xl font-bold text-ui-primary">
              {formatSpacePrice(reservation.priceCents)}
            </p>
            {reservation.dailyPriceCents !== null && (
              <p className="mt-2 text-sm text-ui-muted">
                {reservation.bookedDays}{' '}
                {reservation.bookedDays === 1 ? 'diária' : 'diárias'} a{' '}
                {formatSpacePrice(reservation.dailyPriceCents)}
              </p>
            )}
          </Card>
          <Card>
            <BookingActions
              id={reservation.id}
              status={reservation.status}
              ended={reservation.endsAt <= new Date()}
            />
          </Card>
        </div>
      </div>
      <Card className="mt-5">
        <h2 className="text-xl font-bold tracking-tight">
          Histórico da reserva
        </h2>
        <ol className="mt-3 divide-y divide-ui-border">
          {reservation.history.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <span className="text-sm">
                {item.previous ? statusLabels[item.previous] + ' → ' : ''}
                <strong>{statusLabels[item.status]}</strong>
              </span>
              <time
                dateTime={item.createdAt.toISOString()}
                className="text-xs text-ui-muted"
              >
                {when.format(item.createdAt)}
              </time>
            </li>
          ))}
        </ol>
      </Card>
    </AdminFrame>
  );
}
