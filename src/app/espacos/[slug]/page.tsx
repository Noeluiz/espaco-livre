import {
  Accessibility,
  ArrowLeft,
  Car,
  Flame,
  MapPin,
  UsersRound,
  Utensils,
  Waves,
  Wifi,
  Warehouse,
  Bath,
  CalendarDays,
  Check,
} from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Container } from '@/components/ui/layout';
import { localToday } from '@/features/bookings/dates';
import { BookingPanel } from '@/features/bookings/ui/booking-panel';
import {
  catalogFilters,
  catalogQuery,
  publicPlace,
  publicSlug,
} from '@/features/catalog/filters';
import { getPublicSpace, similarSpaces } from '@/features/catalog/queries';
import { DetailLocation } from '@/features/catalog/ui/detail-location';
import { CatalogGallery } from '@/features/catalog/ui/gallery';
import { CatalogCard } from '@/features/catalog/ui/space-card';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { getDatabase } from '@/server/db';
import { privateRobots, publicPageMetadata } from '@/server/public-metadata';

const lookup = cache(async (slug: string) =>
  publicSlug.safeParse(slug).success
    ? getPublicSpace(getDatabase(), slug)
    : null,
);
const amenityIcons: Record<string, typeof Check> = {
  piscina: Waves,
  churrasqueira: Flame,
  estacionamento: Car,
  wifi: Wifi,
  cozinha: Utensils,
  banheiros: Bath,
  'area-coberta': Warehouse,
  'acesso-sem-degraus': Accessibility,
};

export async function generateMetadata({
  params,
}: PageProps<'/espacos/[slug]'>): Promise<Metadata> {
  const space = await lookup((await params).slug);
  if (!space)
    return {
      title: 'Espaço indisponível · EspaçoLivre',
      robots: privateRobots,
    };
  return publicPageMetadata({
    title: space.name + ' · EspaçoLivre',
    description:
      (space.demonstration ? 'Espaço fictício. ' : '') +
      space.description
        .replace(/\s+/g, ' ')
        .slice(0, space.demonstration ? 138 : 155),
    path: '/espacos/' + space.slug,
    indexable: !space.demonstration,
  });
}

export default async function DetailPage({
  params,
  searchParams,
}: PageProps<'/espacos/[slug]'>) {
  const [space, query] = await Promise.all([
    lookup((await params).slug),
    searchParams,
  ]);
  if (!space) notFound();
  const filters = catalogFilters(query);
  const suggestions = await similarSpaces(getDatabase(), space);
  const back = '/espacos' + catalogQuery(filters);
  const locality = publicPlace(space.city, space.state);
  return (
    <main id="conteudo" tabIndex={-1}>
      <Container className="max-w-[90rem] pt-6 pb-14 sm:pt-8">
        <SpaceLink
          href={back}
          kind="text"
          className="-ml-3 mb-3"
          prefetch={false}
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> Voltar ao catálogo
        </SpaceLink>
        <header className="mb-6 grid justify-items-start gap-2.5 sm:mb-8">
          {(space.category || space.demonstration) && (
            <div className="flex flex-wrap gap-2">
              {space.category && (
                <p className="rounded-full bg-ui-selected px-3 py-1 text-xs font-semibold text-ui-primary">
                  {space.category}
                </p>
              )}
              {space.demonstration && (
                <p className="rounded-full bg-ui-subtle px-3 py-1 text-xs font-semibold text-ui-primary">
                  Espaço fictício de demonstração
                </p>
              )}
            </div>
          )}
          <h1 className="font-display text-[clamp(2.25rem,5.2vw,4.25rem)] leading-[1.03] tracking-[-0.045em] wrap-anywhere text-ui-nav">
            {space.name}
          </h1>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ui-muted">
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="size-4" /> {locality}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UsersRound aria-hidden="true" className="size-4" /> Até{' '}
              {space.capacity} pessoas
            </span>
          </p>
          <a
            href="#disponibilidade"
            className="ui-focus inline-flex min-h-ui-target items-center gap-2 rounded-ui-control px-1 text-sm font-semibold text-ui-primary underline-offset-4 hover:underline lg:hidden"
          >
            <CalendarDays aria-hidden="true" className="size-4" />
            Ver disponibilidade
          </a>
        </header>
        <CatalogGallery photos={space.photos} />
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_23rem]">
          <div className="grid min-w-0 gap-6 rounded-ui-panel border border-ui-border bg-ui-surface p-4 shadow-ui-panel sm:p-7 lg:col-start-1 lg:row-start-1">
            <section aria-labelledby="about-space-title">
              <h2
                id="about-space-title"
                className="text-xl font-bold tracking-tight"
              >
                Sobre o espaço
              </h2>
              <p className="mt-3 leading-7 break-words whitespace-pre-line text-ui-muted">
                {space.description}
              </p>
            </section>
            <section
              aria-labelledby="amenities-title"
              className="border-t border-ui-border pt-6"
            >
              <h2
                id="amenities-title"
                className="text-xl font-bold tracking-tight"
              >
                Comodidades
              </h2>
              {space.amenities.length ? (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {space.amenities.map(({ slug, name }) => {
                    const Icon = amenityIcons[slug] ?? Check;
                    return (
                      <li
                        key={slug}
                        className="flex items-center gap-2.5 rounded-ui-control border border-ui-border bg-ui-subtle px-3 py-2.5 text-sm font-medium"
                      >
                        <Icon
                          className="size-4 shrink-0 text-ui-primary"
                          aria-hidden="true"
                        />{' '}
                        {name}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-ui-muted">
                  Comodidades ainda não informadas.
                </p>
              )}
            </section>
            <section
              aria-labelledby="rules-title"
              className="border-t border-ui-border pt-6"
            >
              <h2 id="rules-title" className="text-xl font-bold tracking-tight">
                Regras de utilização
              </h2>
              <p className="mt-2 leading-7 break-words whitespace-pre-line text-ui-muted">
                {space.usageRules || 'Regras ainda não informadas.'}
              </p>
            </section>
            <DetailLocation
              space={{
                slug: space.slug,
                name: space.name,
                priceCents: space.priceCents,
                point: space.point,
              }}
            />
          </div>
          <BookingPanel
            slug={space.slug}
            capacity={space.capacity}
            priceCents={space.priceCents}
            initialMonth={localToday(space.timeZone).slice(0, 7)}
          />
        </div>
        {suggestions.length > 0 && (
          <section
            aria-labelledby="similar-spaces"
            className="mt-10 border-t border-ui-border pt-7 sm:mt-12 sm:pt-8"
          >
            <h2
              id="similar-spaces"
              className="mb-5 text-2xl font-bold tracking-tight"
            >
              Espaços semelhantes
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {suggestions.map((item) => (
                <CatalogCard
                  key={item.slug}
                  space={item}
                  filters={filters}
                  heading="h3"
                />
              ))}
            </div>
          </section>
        )}
      </Container>
    </main>
  );
}
