import {
  ArrowRight,
  Building2,
  CalendarHeart,
  Compass,
  MapPin,
  Search,
  TentTree,
  Trees,
  UsersRound,
  Warehouse,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { Input, Label, Select } from '@/components/ui/form';
import { Container } from '@/components/ui/layout';
import { SpaceLink } from '@/features/spaces/ui/space-links';
import type { CatalogFacets, PublicCard } from '../queries';
import type { CategoryId } from '../filters';
import { PublicFrame } from './public-frame';
import { CatalogCard } from './space-card';

const categoryIcons = {
  chacaras: Trees,
  saloes: Warehouse,
  sitios: TentTree,
  'ao-ar-livre': Compass,
  casamentos: CalendarHeart,
  corporativos: Building2,
} satisfies Record<CategoryId, typeof Trees>;

export function HomeView({
  facets,
  spaces,
}: {
  facets: CatalogFacets | null;
  spaces: PublicCard[];
}) {
  return (
    <PublicFrame>
      <main id="conteudo">
        <Container className="max-w-[90rem] pt-5 sm:pt-8">
          <section className="relative isolate overflow-hidden rounded-ui-hero bg-ui-primary text-white lg:grid lg:min-h-[27rem] lg:grid-cols-[0.91fr_1.09fr]">
            <div className="z-10 flex flex-col justify-center px-6 pt-8 pb-7 sm:px-10 sm:pt-11 lg:px-12 lg:pb-16">
              <h1 className="max-w-[14ch] text-[clamp(2.15rem,5vw,3.5rem)] leading-[1.02] font-bold tracking-[-0.055em]">
                Encontre o espaço certo para seu próximo evento.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-ui-on-primary-muted sm:text-base">
                Explore chácaras, salões e jardins. Compare fotos, capacidade e
                diária para escolher onde reunir seus convidados.
              </p>
            </div>
            <div className="relative aspect-[16/9] sm:aspect-[16/7] lg:aspect-auto">
              <Image
                src="/catalog/hero.webp"
                alt="Chácara brasileira com piscina, terraço e jardim em meio às colinas"
                fill
                preload
                sizes="(min-width: 1024px) 52vw, 100vw"
                className="object-cover object-[center_59%]"
              />
            </div>
          </section>
          <form
            action="/espacos"
            aria-label="Busca inicial"
            className="relative z-10 mx-auto mt-4 grid gap-3 rounded-ui-panel border border-ui-border bg-ui-surface p-4 shadow-ui-panel sm:grid-cols-2 lg:-mt-9 lg:w-[92%] lg:grid-cols-[1.3fr_1fr_0.7fr_auto] lg:items-end lg:p-5"
          >
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="home-location">Localização</Label>
              <div className="relative">
                <MapPin
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-3 size-4 text-ui-muted"
                />
                <Input
                  id="home-location"
                  className="pl-9"
                  name="q"
                  list="home-cities"
                  placeholder="Cidade ou estado"
                  maxLength={120}
                />
                <datalist id="home-cities">
                  {facets?.cities.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>
            </div>
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="home-category">Categoria</Label>
              <Select id="home-category" name="categoria">
                <option value="">Todas as categorias</option>
                {facets?.categories.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid min-w-0 gap-1.5">
              <Label htmlFor="home-guests">Convidados</Label>
              <Input
                id="home-guests"
                name="convidados"
                type="number"
                min={1}
                max={99999999}
                placeholder="Quantidade"
              />
            </div>
            <Button type="submit" leadingIcon={<Search />}>
              Buscar espaços
            </Button>
          </form>

          {Boolean(facets?.categories.length) && (
            <section
              aria-labelledby="home-categories-title"
              className="mt-10 sm:mt-12"
            >
              <h2
                id="home-categories-title"
                className="text-2xl font-bold tracking-tight"
              >
                Explore por categoria
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {facets?.categories.map(({ id, label }) => {
                  const Icon = categoryIcons[id];
                  return (
                    <li key={id}>
                      <Link
                        href={'/espacos?categoria=' + id}
                        className="ui-focus flex min-h-17 items-center gap-2 rounded-ui-panel border border-ui-border bg-ui-surface px-2.5 py-3 text-sm font-semibold hover:border-ui-primary hover:bg-ui-subtle sm:px-3"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-ui-control bg-ui-subtle text-ui-primary">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 break-words">{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <section
            aria-labelledby="home-featured"
            className="mt-10 pb-11 sm:mt-12 sm:pb-14"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2
                id="home-featured"
                className="text-2xl font-bold tracking-tight sm:text-[1.9rem]"
              >
                Espaços em destaque
              </h2>
              <SpaceLink href="/espacos" kind="text">
                Ver catálogo{' '}
                <ArrowRight className="size-4" aria-hidden="true" />
              </SpaceLink>
            </div>
            {spaces.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {spaces.map((space) => (
                  <CatalogCard key={space.slug} space={space} />
                ))}
              </div>
            ) : (
              <EmptyState
                title={
                  facets
                    ? 'Nenhum espaço em destaque'
                    : 'Destaques temporariamente indisponíveis'
                }
                description="Acesse o catálogo para consultar os espaços."
              />
            )}
          </section>
        </Container>

        <section
          id="como-funciona"
          className="scroll-mt-4 border-t border-ui-border bg-ui-subtle"
        >
          <Container className="grid max-w-[90rem] gap-6 py-9 sm:grid-cols-[1fr_2fr] sm:py-12">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Como funciona
              </h2>
              <p className="mt-2 text-sm text-ui-muted">
                Da busca aos detalhes do local.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="flex gap-3">
                <Search
                  className="mt-1 size-5 shrink-0 text-ui-primary"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-bold">Encontre opções</h3>
                  <p className="mt-1 text-sm leading-6 text-ui-muted">
                    Filtre por localização, capacidade, preço e comodidades.
                  </p>
                </div>
              </div>
              <div className="flex gap-3">
                <UsersRound
                  className="mt-1 size-5 shrink-0 text-ui-primary"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-bold">Conheça cada espaço</h3>
                  <p className="mt-1 text-sm leading-6 text-ui-muted">
                    Veja fotos, compare a diária e consulte as regras do local.
                  </p>
                </div>
              </div>
            </div>
          </Container>
        </section>
      </main>
    </PublicFrame>
  );
}
