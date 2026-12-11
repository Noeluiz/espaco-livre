import { Building2 } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Avatar } from '@/components/ui/avatar';
import { Alert, Badge, EmptyState } from '@/components/ui/feedback';
import { Card } from '@/components/ui/layout';
import { Spinner } from '@/components/ui/loading';
import { bookingSpaces } from '@/features/bookings/owner';
import { dashboard } from '@/features/finance/dashboard';
import { financeId, periodFromQuery } from '@/features/finance/contracts';
import { DashboardFilters } from '@/features/finance/ui/dashboard-filters';
import { DashboardView } from '@/features/finance/ui/dashboard-view';
import type { Database } from '@/server/db/connection';
import { getOwner, ownerAuthContext } from '@/server/auth';
import { listOwnerSpaces } from '@/server/auth/owners';
import { AdminFrame } from './admin-frame';

export const metadata: Metadata = {
  title: 'Painel do proprietário · EspaçoLivre',
  robots: { index: false, follow: false },
};

async function Overview({
  db,
  ownerId,
  query,
}: {
  db: Database;
  ownerId: string;
  query: Record<string, unknown>;
}) {
  const range = periodFromQuery(query);
  const selected = financeId.safeParse(query.space);
  try {
    const spaceId = selected.success ? selected.data : undefined;
    const [spaces, data] = await Promise.all([
      bookingSpaces(db, ownerId),
      dashboard(db, ownerId, spaceId, range.current, range.previous),
    ]);
    return (
      <div className="mt-5">
        {range.error && (
          <Alert className="mb-3" title={range.error} tone="warning" announce />
        )}
        {spaceId && !spaces.some(({ id }) => id === spaceId) && (
          <Alert
            className="mb-3"
            title="Espaço indisponível neste painel."
            tone="warning"
            announce
          />
        )}
        <DashboardFilters
          key={
            range.choice +
            range.current.start +
            range.current.end +
            (spaceId ?? '')
          }
          choice={range.choice}
          selected={spaceId ?? ''}
          spaces={spaces}
          start={range.current.start}
          end={range.current.end}
        />
        <DashboardView
          data={data}
          current={range.current}
          previous={range.previous}
        />
      </div>
    );
  } catch {
    return (
      <Alert
        className="mt-5"
        title="Não foi possível carregar os indicadores."
        tone="danger"
        announce
      >
        <Link href="/admin" className="ui-focus rounded-sm underline">
          Recarregar a visão geral
        </Link>
      </Alert>
    );
  }
}

export default async function OwnerPage({ searchParams }: PageProps<'/admin'>) {
  const owner = await getOwner();
  if (!owner) redirect('/login');
  const { db } = ownerAuthContext();
  const [spaces, query] = await Promise.all([
    listOwnerSpaces(db, owner),
    searchParams,
  ]);

  return (
    <AdminFrame section="overview">
      <header>
        <h1 className="text-[clamp(1.65rem,3.5vw,2.2rem)] leading-tight font-bold tracking-ui-heading">
          Painel do proprietário
        </h1>
        <p className="mt-1 text-sm text-ui-muted">
          Acompanhe reservas, ocupação e recebimentos dos seus espaços.
        </p>
      </header>
      <Suspense
        fallback={
          <p role="status" className="mt-5 flex items-center gap-2">
            <Spinner /> Carregando indicadores…
          </p>
        }
      >
        <Overview db={db} ownerId={owner.id} query={query} />
      </Suspense>
      <Card as="article" className="mt-6 flex flex-wrap items-center gap-4">
        <Avatar decorative name={owner.name} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{owner.name}</p>
          <p className="break-all text-sm text-ui-muted">{owner.email}</p>
        </div>
        <Badge tone="success" dot>
          Sessão ativa
        </Badge>
      </Card>
      <section
        id="seus-espacos"
        aria-labelledby="owner-spaces-title"
        className="mt-8 scroll-mt-5"
      >
        <h2
          id="owner-spaces-title"
          className="mb-3 text-ui-heading font-bold tracking-ui-heading"
        >
          Seus espaços
        </h2>
        {spaces.length ? (
          <ul className="grid gap-3">
            {spaces.map((space) => (
              <li key={space.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href={`/admin/espacos/${space.id}`}
                    className="ui-focus inline-flex items-center gap-2 rounded-ui-control font-medium hover:underline"
                  >
                    <Building2
                      aria-hidden="true"
                      className="size-4 text-ui-primary"
                    />
                    {space.name}
                  </Link>
                  <Badge tone={space.isActive ? 'success' : 'neutral'}>
                    {space.isActive ? 'Ativo' : 'Inativo'}
                  </Badge>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Nenhum espaço vinculado"
            description="Os espaços associados à sua conta aparecerão aqui."
            icon={<Building2 />}
          />
        )}
      </section>
    </AdminFrame>
  );
}
