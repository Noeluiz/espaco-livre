import { Suspense } from 'react';
import { EmptyState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/layout';
import { Spinner } from '@/components/ui/loading';
import { localToday } from '@/features/bookings/dates';
import {
  bookingSpaces,
  monthInput,
  occupancyMonth,
} from '@/features/bookings/owner';
import { OwnerCalendar } from '@/features/bookings/ui/owner-calendar';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { getDatabase } from '@/server/db';
import { AdminFrame } from '../admin-frame';

export const metadata = { title: 'Calendário de ocupação · EspaçoLivre' };

async function Calendar({
  ownerId,
  query,
}: {
  ownerId: string;
  query: { espaco?: unknown; mes?: unknown };
}) {
  const db = getDatabase();
  const spaces = await bookingSpaces(db, ownerId);
  if (!spaces.length)
    return (
      <EmptyState
        className="mt-6"
        title="Nenhum espaço para gerenciar"
        description="Cadastre um espaço para usar o calendário."
      />
    );
  const space = spaces.find(({ id }) => id === query.espaco);
  if (query.espaco !== undefined && !space)
    return (
      <EmptyState
        className="mt-6"
        title="Espaço indisponível"
        description="Selecione um dos seus espaços."
        action={
          <SpaceLink href="/admin/calendario">Voltar ao calendário</SpaceLink>
        }
      />
    );
  const active = space ?? spaces[0];
  const today = localToday(active.zone);
  const result = monthInput.safeParse(query.mes);
  const month = result.success ? result.data : today.slice(0, 7);
  const events = await occupancyMonth(db, ownerId, active.id, month);
  return (
    <OwnerCalendar
      key={active.id + month}
      spaceId={active.id}
      month={month}
      today={today}
      events={events}
      spaces={spaces}
    />
  );
}

export default async function CalendarPage({
  searchParams,
}: PageProps<'/admin/calendario'>) {
  const owner = await requireSpaceOwner();
  return (
    <AdminFrame section="calendar">
      <PageHeader
        title="Calendário de ocupação"
        description="Consulte os eventos por espaço e bloqueie períodos para uso próprio."
        actions={<SpaceLink href="/admin/reservas">Ver reservas</SpaceLink>}
      />
      <Suspense
        fallback={
          <p role="status" className="mt-6 flex items-center gap-2">
            <Spinner /> Carregando calendário…
          </p>
        }
      >
        <Calendar ownerId={owner.id} query={await searchParams} />
      </Suspense>
    </AdminFrame>
  );
}
