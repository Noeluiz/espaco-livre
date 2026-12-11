import {
  ArrowRight,
  Building2,
  CalendarHeart,
  Compass,
  MapPin,
  MoveUpRight,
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
    <PublicFrame home>
      <main id="conteudo">
        <section className="bg-ui-primary text-ui-on-primary">
          <Container className="max-w-[90rem] pt-5 pb-5 md:pt-7 md:pb-7">
            <div className="grid items-center gap-5 md:grid-cols-[0.9fr_1.1fr] md:gap-8 lg:gap-12">
              <div className="min-w-0 pt-7 pb-2 md:py-10">
                <p className="mb-4 text-xs font-semibold tracking-[0.14em] text-ui-on-primary-muted uppercase">
                  Encontre seu próximo espaço
                </p>
                <h1 className="max-w-[18ch] text-[clamp(2.4rem,5.2vw,4.25rem)] leading-[1.01] font-bold tracking-[-0.055em] text-balance">
                  Grandes momentos começam no lugar certo.
                </h1>
                <p className="mt-5 max-w-[39ch] text-base leading-relaxed text-ui-on-primary-muted lg:text-lg">
                  Descubra chácaras, salões e jardins para celebrar, reunir e
                  criar memórias.
                </p>
              </div>
              <div className="relative aspect-[16/9] overflow-hidden rounded-ui-hero md:aspect-[4/3] lg:aspect-[1.56]">
                <Image
                  src="/catalog/hero.webp"
                  alt="Chácara brasileira com piscina, terraço e jardim em meio às colinas"
                  fill
                  preload
                  sizes="(min-width: 1440px) 720px, (min-width: 768px) 56vw, calc(100vw - 32px)"
                  className="object-cover object-[center_58%]"
                />
                <span className="absolute right-3 bottom-3 rounded-full bg-ui-fg/85 px-2.5 py-1 text-xs text-white">
                  Imagem ilustrativa
                </span>
              </div>
            </div>
            <form
              action="/espacos"
              aria-label="Busca inicial"
              className="mt-4 grid grid-cols-2 gap-3 rounded-ui-panel bg-ui-surface p-3 text-ui-fg sm:p-4 md:grid-cols-[1.25fr_1fr_0.65fr_auto] md:items-end lg:gap-4"
            >
              <div className="col-span-2 grid min-w-0 gap-1.5 sm:col-span-1">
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
                  <option value="">Todas</option>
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
              <Button
                type="submit"
                leadingIcon={<Search />}
                className="col-span-2 w-full sm:col-span-1 sm:self-end md:w-auto"
              >
                Buscar espaços
              </Button>
            </form>
          </Container>
        </section>

        <Container className="max-w-[90rem]">
          {Boolean(facets?.categories.length) && (
            <section
              aria-labelledby="home-categories-title"
              className="mt-8 sm:mt-11"
            >
              <h2
                id="home-categories-title"
                className="text-2xl font-bold tracking-tight"
              >
                Encontre o espaço ideal
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {facets?.categories.map(({ id, label }) => {
                  const Icon = categoryIcons[id];
                  return (
                    <li key={id}>
                      <Link
                        href={'/espacos?categoria=' + id}
                        className="ui-focus group flex min-h-22 flex-col items-center justify-center gap-2 rounded-ui-panel border border-ui-border bg-ui-surface p-3 text-center text-sm font-semibold motion-safe:transition-colors hover:border-ui-primary hover:bg-ui-subtle"
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-ui-control bg-ui-subtle text-ui-primary group-hover:bg-ui-selected">
                          <Icon
                            className="size-[1.125rem]"
                            aria-hidden="true"
                          />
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
                  <CatalogCard key={space.slug} space={space} heading="h3" />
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
        <Container className="max-w-[90rem] py-8 sm:py-12">
          <section
            aria-labelledby="home-owner"
            className="flex flex-wrap items-center justify-between gap-5 rounded-ui-hero border border-ui-border bg-ui-surface p-5 sm:p-8"
          >
            <div>
              <h2 id="home-owner" className="text-2xl font-bold tracking-tight">
                Tem um espaço para eventos?
              </h2>
              <p className="mt-2 text-sm leading-6 text-ui-muted">
                Conheça o painel para cadastrar seu espaço, organizar as fotos e
                definir o que aparece no catálogo.
              </p>
            </div>
            <SpaceLink href="/admin" kind="primary">
              Área do proprietário{' '}
              <MoveUpRight className="size-4" aria-hidden="true" />
            </SpaceLink>
          </section>
        </Container>
      </main>
    </PublicFrame>
  );
}
