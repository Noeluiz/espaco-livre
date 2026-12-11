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
  Check,
} from 'lucide-react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { Card, Container } from '@/components/ui/layout';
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
import { formatSpacePrice } from '@/features/spaces/schema';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import { getDatabase } from '@/server/db';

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
  if (!space) return { title: 'Espaço indisponível · EspaçoLivre' };
  return {
    title: space.name + ' · EspaçoLivre',
    description: space.description.replace(/\s+/g, ' ').slice(0, 155),
    alternates: { canonical: '/espacos/' + space.slug },
  };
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
    <main id="conteudo">
      <Container className="max-w-[90rem] pt-6 pb-14 sm:pt-8">
        <SpaceLink
          href={back}
          kind="text"
          className="-ml-3 mb-3"
          prefetch={false}
        >
          <ArrowLeft aria-hidden="true" className="size-4" /> Voltar ao catálogo
        </SpaceLink>
        <header className="mb-6 grid gap-2">
          {space.category && (
            <p className="text-sm font-semibold text-ui-primary">
              {space.category}
            </p>
          )}
          <h1 className="text-[clamp(2.2rem,4.7vw,3.6rem)] leading-[1.03] font-bold tracking-[-0.05em] break-words">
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
        </header>
        <CatalogGallery photos={space.photos} />
        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
          <div className="grid min-w-0 gap-6 rounded-ui-panel border border-ui-border bg-ui-surface p-5 sm:p-7 lg:col-start-1 lg:row-start-1">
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
                        className="flex items-center gap-2 rounded-ui-control bg-ui-subtle px-3 py-2.5 text-sm font-medium"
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
          <Card className="order-first grid gap-3 lg:sticky lg:top-5 lg:order-none lg:row-start-1 lg:col-start-2">
            <h2 className="text-sm font-semibold text-ui-muted">
              Preço do espaço
            </h2>
            <p className="flex flex-wrap items-baseline gap-x-2 text-ui-primary">
              <strong className="text-[clamp(1.65rem,3vw,2.2rem)] leading-tight tracking-tight">
                {formatSpacePrice(space.priceCents)}
              </strong>
              <span className="text-sm text-ui-muted">por diária</span>
            </p>
            <div className="mt-2 grid gap-2 border-t border-ui-border pt-4 text-sm text-ui-muted">
              <p className="flex items-center gap-2">
                <UsersRound className="size-4 shrink-0" aria-hidden="true" />{' '}
                Até {space.capacity} pessoas
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0" aria-hidden="true" />{' '}
                {locality}
              </p>
            </div>
          </Card>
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
