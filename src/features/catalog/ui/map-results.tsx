'use client';

import { ArrowUpRight, MapPin, X } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useCallback, useMemo, useRef, useState } from 'react';
import { IconButton } from '@/components/ui/button';
import { Select } from '@/components/ui/form';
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
  return points.length ? <MapPanel points={points} selected={null} /> : null;
}

export function MapResults({
  spaces,
  mapSpaces,
  limited,
  filters,
}: {
  spaces: PublicCard[];
  mapSpaces: PublicCard[];
  limited: boolean;
  filters: CatalogFilters;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const mapSection = useRef<HTMLElement>(null);
  const markerSelect = useRef<HTMLSelectElement>(null);
  const points = useMemo(
    () =>
      mapSpaces.flatMap(({ point, slug, name, priceCents }) =>
        point ? [{ ...point, slug, name, priceCents }] : [],
      ),
    [mapSpaces],
  );
  const chosen = mapSpaces.find((space) => space.slug === selected);
  const selectPin = useCallback((slug: string) => {
    setSelected(slug);
    const section = mapSection.current;
    if (!section) return;
    const { top } = section.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight - 180) {
      section.scrollIntoView({ block: 'start' });
    }
  }, []);

  function locate(slug: string) {
    selectPin(slug);
    markerSelect.current?.focus({ preventScroll: true });
  }
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
      <section
        ref={mapSection}
        aria-label="Mapa de espaços"
        className="min-w-0 scroll-mt-3 lg:sticky lg:top-4"
      >
        {points.length ? (
          <>
            <div className="relative isolate">
              <MapPanel
                points={points}
                selected={selected}
                onSelect={selectPin}
                browse
              />
              {chosen && (
                <article
                  aria-label="Espaço selecionado no mapa"
                  className="absolute top-3 right-3 left-17 z-10 ml-auto grid max-w-[24rem] grid-cols-[3rem_minmax(0,1fr)_2rem] items-start gap-2 rounded-ui-panel border border-ui-border bg-white p-2.5 shadow-ui-overlay sm:grid-cols-[5rem_minmax(0,1fr)_2rem] sm:gap-3"
                >
                  <CatalogPhoto
                    picture={chosen.photo}
                    eager
                    className="h-full min-h-20 rounded-ui-control"
                  />
                  <div className="min-w-0">
                    <h2 className="line-clamp-2 text-sm leading-snug font-bold wrap-anywhere">
                      {chosen.name}
                    </h2>
                    <p className="truncate text-xs text-ui-muted">
                      {publicPlace(chosen.city, chosen.state)}
                    </p>
                    <p className="mt-1 text-sm font-bold text-ui-primary">
                      {formatSpacePrice(chosen.priceCents)}{' '}
                      <span className="text-xs font-normal text-ui-muted">
                        / diária
                      </span>
                    </p>
                    <SpaceLink
                      href={detailUrl(chosen.slug, filters)}
                      kind="text"
                      className="-ml-3 min-h-8 justify-start py-1 text-xs"
                    >
                      Ver detalhes{' '}
                      <ArrowUpRight
                        className="size-3.5 shrink-0"
                        aria-hidden="true"
                      />
                    </SpaceLink>
                  </div>
                  <IconButton
                    label="Fechar prévia"
                    icon={<X />}
                    size="sm"
                    className="justify-self-end"
                    onClick={() => {
                      setSelected(null);
                      markerSelect.current?.focus({ preventScroll: true });
                    }}
                  />
                </article>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ui-muted">
                {points.length === 1
                  ? '1 espaço com localização aproximada'
                  : `${points.length} espaços com localização aproximada`}
                {limited && '. Refine os filtros para ver mais pontos.'}
              </p>
              <Select
                ref={markerSelect}
                aria-label="Selecionar espaço no mapa"
                className="w-full sm:max-w-52"
                value={selected ?? ''}
                onChange={(event) => {
                  if (event.target.value) selectPin(event.target.value);
                  else setSelected(null);
                }}
              >
                <option value="">Selecionar espaço</option>
                {mapSpaces.map(({ slug, name }) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
          </>
        ) : (
          <EmptyState
            title="Sem localizações no mapa"
            description="Os espaços e suas informações continuam disponíveis nos resultados."
            icon={<MapPin />}
          />
        )}
      </section>
      <div className="grid min-w-0 gap-3 md:grid-cols-2 lg:grid-cols-1">
        {spaces.map((space, index) => (
          <CatalogCard
            key={space.slug}
            filters={filters}
            space={space}
            selected={space.slug === selected}
            eager={index < 3}
            compact
            onLocate={space.point ? () => locate(space.slug) : undefined}
          />
        ))}
      </div>
    </div>
  );
}
