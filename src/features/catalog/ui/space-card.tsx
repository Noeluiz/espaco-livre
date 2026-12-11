import { ArrowUpRight, MapPin, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { formatSpacePrice } from '@/features/spaces/schema';
import { detailUrl, publicPlace, type CatalogFilters } from '../filters';
import type { PublicCard } from '../queries';
import { CatalogPhoto } from './photo';

export function CatalogCard({
  space,
  filters,
  selected,
  onLocate,
  eager = false,
  priority = false,
  compact = false,
  heading: Heading = 'h2',
}: {
  space: PublicCard;
  filters?: CatalogFilters;
  selected?: boolean;
  onLocate?: () => void;
  eager?: boolean;
  priority?: boolean;
  compact?: boolean;
  heading?: 'h2' | 'h3';
}) {
  return (
    <article
      className={
        'group relative grid min-w-0 overflow-hidden rounded-ui-panel border bg-ui-surface shadow-ui-panel motion-safe:transition-colors focus-within:border-ui-primary hover:border-ui-control ' +
        (compact
          ? 'grid-cols-[5.75rem_minmax(0,1fr)] lg:grid-cols-[9.5rem_minmax(0,1fr)] '
          : 'grid-rows-[auto_1fr] ') +
        (selected
          ? 'border-ui-primary ring-1 ring-ui-primary'
          : 'border-ui-border')
      }
    >
      <div className="relative">
        <CatalogPhoto
          picture={space.photo}
          eager={eager}
          priority={priority}
          sizes={compact ? '(min-width: 1024px) 152px, 92px' : undefined}
          className={
            (compact ? 'h-full min-h-28 w-full ' : 'aspect-[1.48] ') +
            '[&_img]:motion-safe:transition-transform [&_img]:motion-safe:duration-300 group-hover:[&_img]:motion-safe:scale-[1.035]'
          }
        />
        {space.demonstration && !compact && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-ui-fg/85 px-2 py-1 text-[0.68rem] font-medium text-white">
            Demonstração
          </span>
        )}
      </div>
      <div
        className={
          'grid min-w-0 grid-rows-[1fr_auto] gap-2 ' +
          (compact ? 'p-3 sm:p-4' : 'p-4 sm:p-5')
        }
      >
        <div>
          {space.demonstration && compact && (
            <p className="mb-1 text-xs font-semibold text-ui-muted">
              Demonstração
            </p>
          )}
          {space.category && (
            <p className="mb-1 inline-flex rounded-full bg-ui-subtle px-2.5 py-1 text-[0.7rem] font-semibold text-ui-primary">
              {space.category}
            </p>
          )}
          <Heading className="text-lg leading-tight font-bold tracking-tight break-words">
            <Link
              href={detailUrl(space.slug, filters)}
              prefetch={false}
              className="ui-focus rounded-sm after:absolute after:inset-0 after:content-[''] group-hover:underline"
            >
              {space.name}
            </Link>
          </Heading>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ui-muted sm:text-sm">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />{' '}
              {publicPlace(space.city, space.state)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <UsersRound className="size-3.5" aria-hidden="true" /> Até{' '}
              {space.capacity} pessoas
            </span>
          </p>
        </div>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-ui-border pt-2.5">
          <p className="text-ui-primary">
            <strong className="text-lg tabular-nums">
              {formatSpacePrice(space.priceCents)}
            </strong>{' '}
            <span className="text-xs text-ui-muted">/ diária</span>
          </p>
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-full bg-ui-subtle text-ui-primary group-hover:bg-ui-selected"
          >
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </span>
          {onLocate && (
            <Button
              variant="outline"
              size="sm"
              className="relative z-10 w-full"
              onClick={onLocate}
              aria-pressed={Boolean(selected)}
              aria-label={'Localizar ' + space.name + ' no mapa'}
              leadingIcon={<MapPin />}
            >
              Localizar no mapa
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
