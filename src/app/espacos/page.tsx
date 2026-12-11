import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Map as MapIcon,
  Search,
  X,
} from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Alert, EmptyState } from '@/components/ui/feedback';
import { Container } from '@/components/ui/layout';
import { Skeleton, Spinner } from '@/components/ui/loading';
import {
  catalogFilters,
  catalogQuery,
  categories,
  publicPlace,
  type CatalogFilters,
} from '@/features/catalog/filters';
import { formatSpacePrice } from '@/features/spaces/schema';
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
      <div
        aria-hidden="true"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {['first', 'second', 'third'].map((slot) => (
          <div
            key={slot}
            className="overflow-hidden rounded-ui-panel border border-ui-border bg-ui-surface"
          >
            <Skeleton className="aspect-[16/10] rounded-none bg-ui-subtle" />
            <div className="grid gap-3 p-5">
              <Skeleton className="h-4 w-2/3 bg-ui-subtle" />
              <Skeleton className="h-4 w-1/3 bg-ui-subtle" />
            </div>
          </div>
        ))}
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
  const amenityNames = new Map(
    facets.amenities.map(({ slug, name }) => [slug, name]),
  );
  const chips: { label: string; remove: Partial<CatalogFilters> }[] = [];
  if (current.term)
    chips.push({ label: 'Busca · ' + current.term, remove: { term: '' } });
  if (current.city || current.state)
    chips.push({
      label: publicPlace(current.city || null, current.state ?? null),
      remove: { city: '', state: undefined },
    });
  const category = categories.find(({ id }) => id === current.category);
  if (category)
    chips.push({ label: category.label, remove: { category: undefined } });
  if (current.guests !== undefined)
    chips.push({
      label: `${current.guests} pessoas ou mais`,
      remove: { guests: undefined },
    });
  if (current.min !== undefined)
    chips.push({
      label: 'A partir de ' + formatSpacePrice(current.min),
      remove: { min: undefined },
    });
  if (current.max !== undefined)
    chips.push({
      label: 'Até ' + formatSpacePrice(current.max),
      remove: { max: undefined },
    });
  for (const slug of current.amenitySlugs) {
    chips.push({
      label: amenityNames.get(slug) ?? slug,
      remove: {
        amenitySlugs: current.amenitySlugs.filter((item) => item !== slug),
      },
    });
  }
  if (current.sort !== 'nome')
    chips.push({
      label: current.sort === 'menor-preco' ? 'Menor preço' : 'Maior preço',
      remove: { sort: 'nome' },
    });
  const clear = map ? '/espacos?vista=mapa' : '/espacos';
  return (
    <>
      {facets.categories.length > 0 && (
        <nav
          aria-label="Categorias de espaços"
          className="mb-4 hidden flex-wrap gap-2 md:flex"
        >
          {[
            { id: undefined, label: 'Todas as categorias' },
            ...facets.categories,
          ].map(({ id, label }) => (
            <SpaceLink
              key={label}
              href={href({ ...current, category: id, page: 1 })}
              kind={current.category === id ? 'primary' : 'outline'}
              aria-current={current.category === id ? 'true' : undefined}
              className="rounded-full px-4"
            >
              {label}
            </SpaceLink>
          ))}
        </nav>
      )}
      <CatalogForm
        key={'filters' + catalogQuery(current)}
        facets={facets}
        filters={current}
      />
      {chips.length > 0 && (
        <div
          aria-label="Filtros ativos"
          role="group"
          className="mb-5 flex flex-wrap items-center gap-2"
        >
          {chips.map(({ label, remove }, index) => (
            <SpaceLink
              key={index}
              href={href({ ...current, ...remove, page: 1 })}
              kind="text"
              aria-label={'Remover filtro ' + label}
              className="max-w-full rounded-full border-ui-border bg-ui-subtle text-left"
            >
              <span className="min-w-0 wrap-anywhere">{label}</span>
              <X aria-hidden="true" className="size-3.5 shrink-0" />
            </SpaceLink>
          ))}
          {data.total > 0 && (
            <SpaceLink href={clear} kind="text">
              Limpar filtros
            </SpaceLink>
          )}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-t border-ui-border pt-4">
        <div>
          <p role="status" className="font-semibold">
            {data.total === 1
              ? '1 espaço encontrado'
              : data.total + ' espaços encontrados'}
          </p>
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
            <MapIcon className="size-4" aria-hidden="true" /> Mapa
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
          mapSpaces={data.mapSpaces}
          limited={data.mapLimited}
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
      <Container className="min-h-[67vh] max-w-[90rem] pt-7 pb-14 sm:pt-10">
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
