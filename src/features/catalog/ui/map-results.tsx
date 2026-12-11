'use client';

import { MapPin } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/feedback';
import { Spinner } from '@/components/ui/loading';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { formatSpacePrice } from '@/features/spaces/schema';
import { detailUrl, publicPlace, type CatalogFilters } from '../filters';
import type { PublicCard } from '../queries';
import { CatalogCard } from './space-card';
import { CatalogPhoto } from './photo';

const waiting = () => (
  <div className="grid h-[22rem] place-items-center rounded-ui-panel border border-ui-border bg-ui-subtle">
    <Spinner label="Carregando mapa" />
  </div>
);
const MapPanel = dynamic(() => import('./map-panel'), {
  ssr: false,
  loading: waiting,
});
const noop = () => {};

export function ApproximateMap({
  space,
}: {
  space: Pick<PublicCard, 'point' | 'slug' | 'name' | 'priceCents'>;
}) {
  const points = useMemo(
    () =>
      space.point
        ? [
            {
              ...space.point,
              slug: space.slug,
              name: space.name,
              priceCents: space.priceCents,
            },
          ]
        : [],
    [space],
  );
  return points.length ? (
    <MapPanel points={points} selected={null} onSelect={noop} />
  ) : null;
}

export function MapResults({
  spaces,
  filters,
}: {
  spaces: PublicCard[];
  filters: CatalogFilters;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const points = useMemo(
    () =>
      spaces.flatMap(({ point, slug, name, priceCents }) =>
        point ? [{ ...point, slug, name, priceCents }] : [],
      ),
    [spaces],
  );
  const chosen = spaces.find((space) => space.slug === selected);
  return (
    <div className="grid gap-5 xl:grid-cols-[1.13fr_1fr] xl:items-start">
      <section
        aria-label="Mapa de espaços"
        className="min-w-0 xl:sticky xl:top-4"
      >
        {points.length ? (
          <MapPanel
            points={points}
            selected={selected}
            onSelect={setSelected}
          />
        ) : (
          <EmptyState
            title="Sem marcadores nesta página"
            description="Os espaços e suas informações continuam disponíveis nos resultados."
            icon={<MapPin />}
          />
        )}
        <p className="mt-2 text-xs text-ui-muted">
          {points.length} de {spaces.length} espaços desta página com ponto
          aproximado.
        </p>
        {chosen && (
          <article
            aria-label="Espaço selecionado no mapa"
            className="mt-3 flex min-w-0 items-center gap-3 rounded-ui-panel border border-ui-border bg-white p-3 shadow-ui-panel"
          >
            <CatalogPhoto
              picture={chosen.photo}
              className="h-16 w-20 shrink-0 rounded-ui-control"
            />
            <div className="min-w-0 flex-1">
              <h2 className="font-bold break-words">{chosen.name}</h2>
              <p className="text-xs text-ui-muted">
                {publicPlace(chosen.city, chosen.state)} ·{' '}
                {formatSpacePrice(chosen.priceCents)}/diária
              </p>
              <SpaceLink
                href={detailUrl(chosen.slug, filters)}
                kind="text"
                className="-ml-3"
              >
                Ver detalhes
              </SpaceLink>
            </div>
          </article>
        )}
      </section>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-1">
        {spaces.map((space, index) => (
          <CatalogCard
            key={space.slug}
            filters={filters}
            space={space}
            selected={space.slug === selected}
            eager={index < 2}
            compact
            onLocate={space.point ? () => setSelected(space.slug) : undefined}
          />
        ))}
      </div>
    </div>
  );
}
