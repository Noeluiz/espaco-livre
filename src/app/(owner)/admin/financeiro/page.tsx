import { Suspense } from 'react';
import { Spinner } from '@/components/ui/loading';
import { bookingSpaces } from '@/features/bookings/owner';
import { financeList } from '@/features/finance/reports';
import { FinanceListView } from '@/features/finance/ui/finance-list';
import { requireSpaceOwner } from '@/features/spaces/portal-access';
import { getDatabase } from '@/server/db';
import { AdminFrame } from '../admin-frame';

export const metadata = { title: 'Financeiro · EspaçoLivre' };
async function Results({ ownerId }: { ownerId: string }) {
  const db = getDatabase();
  const [spaces, data] = await Promise.all([
    bookingSpaces(db, ownerId),
    financeList(db, ownerId, { view: 'balances', q: '', page: 1 }),
  ]);
  return <FinanceListView spaces={spaces} initial={data} />;
}

export default async function FinancePage() {
  const owner = await requireSpaceOwner();
  return (
    <AdminFrame section="finance">
      <header>
        <h1 className="text-[clamp(1.65rem,3.5vw,2.2rem)] leading-tight font-bold tracking-ui-heading">
          Financeiro
        </h1>
        <p className="mt-1 text-sm text-ui-muted">
          Acompanhe saldos, registre pagamentos e consulte os estornos dos seus
          espaços.
        </p>
      </header>
      <Suspense
        fallback={
          <p role="status" className="mt-5 flex items-center gap-2">
            <Spinner /> Carregando financeiro…
          </p>
        }
      >
        <Results ownerId={owner.id} />
      </Suspense>
    </AdminFrame>
  );
}
