import { Suspense } from 'react';
import { CalendarDays } from 'lucide-react';
import { PageHeader } from '@/components/ui/layout';
import { Spinner } from '@/components/ui/loading';
import { bookingSpaces, listBookings } from '@/features/bookings/owner';
import { OwnerBookingList } from '@/features/bookings/ui/owner-list';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { getDatabase } from '@/server/db';
import { AdminFrame } from '../admin-frame';

export const metadata = { title: 'Reservas · EspaçoLivre' };

async function Results({ ownerId }: { ownerId: string }) {
  const db = getDatabase();
  const [initial, spaces] = await Promise.all([
    listBookings(db, ownerId, { q: '', page: 1, order: 'recent' }),
    bookingSpaces(db, ownerId),
  ]);
  return <OwnerBookingList initial={initial} spaces={spaces} />;
}

export default async function ReservationsPage() {
  const owner = await requireSpaceOwner();
  return (
    <AdminFrame section="bookings">
      <PageHeader
        title="Reservas"
        description="Acompanhe solicitações e gerencie as reservas dos seus espaços."
        actions={
          <SpaceLink href="/admin/calendario">
            <CalendarDays className="size-4" aria-hidden="true" /> Calendário de
            ocupação
          </SpaceLink>
        }
      />
      <Suspense
        fallback={
          <p role="status" className="mt-6 flex items-center gap-2">
            <Spinner /> Carregando reservas…
          </p>
        }
      >
        <Results ownerId={owner.id} />
      </Suspense>
    </AdminFrame>
  );
}
