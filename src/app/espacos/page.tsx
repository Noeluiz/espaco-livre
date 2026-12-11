import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Map,
  Search,
} from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Alert, EmptyState } from '@/components/ui/feedback';
import { Container } from '@/components/ui/layout';
import { Skeleton, Spinner } from '@/components/ui/loading';
import {
  catalogFilters,
  catalogQuery,
  type CatalogFilters,
} from '@/features/catalog/filters';
import { browseCatalog, catalogFacets } from '@/features/catalog/queries';
import { CatalogForm } from '@/features/catalog/ui/catalog-form';
import { MapResults } from '@/features/catalog/ui/map-results';
import { CatalogCard } from '@/features/catalog/ui/space-card';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { getDatabase } from '@/server/db';

export const metadata: Metadata = {
  title: 'Espaços para eventos · EspaçoLivre',
  description:
    'Explore espaços para eventos no catálogo. Compare capacidade, localização, comodidades e diária.',
};
const href = (filters: CatalogFilters) => '/espacos' + catalogQuery(filters);

function CatalogLoading() {
  return (
    <div
      role="status"
      aria-label="Carregando catálogo"
      className="mt-5 grid gap-5"
    >
      <div className="flex items-center gap-3 text-ui-muted">
        <Spinner /> Carregando espaços…
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-56 bg-ui-subtle" />
        <Skeleton className="h-56 bg-ui-subtle" />
        <Skeleton className="h-56 bg-ui-subtle" />
      </div>
    </div>
  );
}

async function Results({ filters }: { filters: CatalogFilters }) {
  const map = filters.view === 'mapa';
  let data: Awaited<ReturnType<typeof browseCatalog>>,
    facets: Awaited<ReturnType<typeof catalogFacets>>;
  try {
    const db = getDatabase();
    [data, facets] = await Promise.all([
      browseCatalog(db, filters),
      catalogFacets(db),
    ]);
  } catch {
    return (
      <Alert
        tone="danger"
        announce
        title="Catálogo temporariamente indisponível"
      >
        <p>Atualize a página para tentar novamente.</p>
      </Alert>
    );
  }
  const current = { ...filters, page: data.page };
  const hasFilters =
    current.term ||
    current.city ||
    current.state ||
    current.category ||
    current.guests !== undefined ||
    current.min !== undefined ||
    current.max !== undefined ||
    current.amenitySlugs.length > 0 ||
    current.sort !== 'nome';
  const clear = map ? '/espacos?vista=mapa' : '/espacos';
  return (
    <>
      <CatalogForm
        key={'filters' + catalogQuery(current)}
        facets={facets}
        filters={current}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p role="status" className="font-semibold">
            {data.total === 1
              ? '1 espaço encontrado'
              : data.total + ' espaços encontrados'}
          </p>
          {data.total > 0 && hasFilters && (
            <SpaceLink href={clear} kind="text">
              Limpar filtros
            </SpaceLink>
          )}
        </div>
        <nav
          aria-label="Visualização de espaços"
          className="flex flex-wrap gap-1 rounded-ui-control border border-ui-border bg-ui-surface p-1"
        >
          <SpaceLink
            href={href({ ...current, view: 'lista' })}
            scroll={false}
            kind={map ? 'text' : 'primary'}
            aria-current={map ? undefined : 'page'}
          >
            <LayoutGrid className="size-4" aria-hidden="true" /> Lista
          </SpaceLink>
          <SpaceLink
            href={href({ ...current, view: 'mapa' })}
            scroll={false}
            kind={map ? 'primary' : 'text'}
            aria-current={map ? 'page' : undefined}
          >
            <Map className="size-4" aria-hidden="true" /> Mapa
          </SpaceLink>
        </nav>
      </div>
      {!data.rows.length ? (
        <EmptyState
          icon={<Search />}
          className="min-h-56 justify-center"
          title="Nenhum espaço encontrado"
          description="Experimente outra localização, ajuste a capacidade ou limpe os filtros."
          action={
            <SpaceLink href={clear} kind="primary">
              Limpar filtros
            </SpaceLink>
          }
        />
      ) : map ? (
        <MapResults
          key={'map' + catalogQuery(current)}
          spaces={data.rows}
          filters={current}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:gap-5">
          {data.rows.map((space, index) => (
            <CatalogCard
              key={space.slug}
              space={space}
              filters={current}
              eager={index < 3}
            />
          ))}
        </div>
      )}
      {data.totalPages > 1 && (
        <nav
          aria-label="Paginação do catálogo"
          className="mt-7 flex flex-wrap items-center justify-center gap-3"
        >
          {data.page > 1 && (
            <SpaceLink href={href({ ...current, page: data.page - 1 })}>
              <ChevronLeft className="size-4" aria-hidden="true" /> Anterior
            </SpaceLink>
          )}
          <span className="px-1 text-sm text-ui-muted">
            Página {data.page} de {data.totalPages}
          </span>
          {data.page < data.totalPages && (
            <SpaceLink href={href({ ...current, page: data.page + 1 })}>
              Próxima <ChevronRight className="size-4" aria-hidden="true" />
            </SpaceLink>
          )}
        </nav>
      )}
    </>
  );
}

export default async function CatalogPage({
  searchParams,
}: PageProps<'/espacos'>) {
  const filters = catalogFilters(await searchParams);
  return (
    <main id="conteudo">
      <Container className="min-h-[67vh] max-w-[90rem] pt-8 pb-14 sm:pt-11">
        <header className="mb-6">
          <h1 className="text-[clamp(2rem,4.7vw,3.15rem)] leading-[1.04] font-bold tracking-[-0.045em]">
            Explore espaços
          </h1>
          <p className="mt-2 text-ui-muted">
            Encontre o local certo por região, capacidade e diária.
          </p>
        </header>
        <Suspense key={catalogQuery(filters)} fallback={<CatalogLoading />}>
          <Results filters={filters} />
        </Suspense>
      </Container>
    </main>
  );
}
