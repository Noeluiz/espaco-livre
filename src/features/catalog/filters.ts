import '../../lib/zod';
import { z } from 'zod';

export const photoPreviewWidths = [480, 768, 1200] as const;
import { priceInReais, states } from '../spaces/schema';

export const catalogPath = '/espacos';
export const catalogPageSize = 9;
export const categories = [
  { id: 'chacaras', label: 'Chácaras', aliases: ['chacara', 'chacaras'] },
  {
    id: 'saloes',
    label: 'Salões de festas',
    aliases: ['salao', 'salao de festa', 'salao de festas', 'saloes de festas'],
  },
  { id: 'sitios', label: 'Sítios', aliases: ['sitio', 'sitios', 'fazenda'] },
  {
    id: 'ao-ar-livre',
    label: 'Ao ar livre',
    aliases: [
      'area de lazer',
      'ao ar livre',
      'espaco ao ar livre',
      'area ao ar livre',
    ],
  },
  {
    id: 'casamentos',
    label: 'Casamentos',
    aliases: ['casamento', 'casamentos', 'espaco para casamentos'],
  },
  {
    id: 'corporativos',
    label: 'Corporativos',
    aliases: [
      'corporativo',
      'corporativos',
      'eventos corporativos',
      'espaco corporativo',
    ],
  },
] as const;
export const categoryIds = [
  'chacaras',
  'saloes',
  'sitios',
  'ao-ar-livre',
  'casamentos',
  'corporativos',
] as const;
export type CategoryId = (typeof categoryIds)[number];
export const sortOptions = ['nome', 'menor-preco', 'maior-preco'] as const;
type Parameters = Record<string, string | string[] | undefined>;

export const fold = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
export const literalPattern = (value: string) =>
  '%' + fold(value).replace(/[\\_%]/g, (character) => '\\' + character) + '%';
export function categoryFor(value: string) {
  return categories.find((category) =>
    category.aliases.some((alias) => alias === fold(value)),
  );
}
const integer = z
  .string()
  .regex(/^\d{1,8}$/)
  .transform(Number)
  .pipe(z.number().int().positive());
const amenities = z.string().regex(/^[a-z0-9-]{1,80}$/);
const currencyInput = new Intl.NumberFormat('pt-BR', {
  useGrouping: false,
  maximumFractionDigits: 2,
});
export const inputPrice = (centavos?: number) =>
  centavos === undefined ? '' : currencyInput.format(centavos / 100);

export function catalogFilters(query: Parameters) {
  const term = z.string().trim().max(120).catch('').parse(query.q);
  const city = z.string().trim().max(100).catch('').parse(query.cidade);
  const state = z.enum(states).optional().catch(undefined).parse(query.uf);
  const category = z
    .enum(categoryIds)
    .optional()
    .catch(undefined)
    .parse(query.categoria);
  const guests = integer.optional().catch(undefined).parse(query.convidados);
  const from = priceInReais.optional().catch(undefined).parse(query.min);
  const to = priceInReais.optional().catch(undefined).parse(query.max);
  const inverted = from !== undefined && to !== undefined && from > to;
  const requested = Array.isArray(query.comodidade)
    ? query.comodidade
    : query.comodidade
      ? [query.comodidade]
      : [];
  const amenitySlugs = [
    ...new Set(
      requested
        .slice(0, 20)
        .filter((slug) => amenities.safeParse(slug).success),
    ),
  ].sort();
  const sort = z.enum(sortOptions).catch('nome').parse(query.ordem);
  const page = integer.catch(1).parse(query.pagina);
  const view = query.vista === 'mapa' ? ('mapa' as const) : ('lista' as const);
  return {
    term,
    city,
    state,
    category,
    guests,
    min: inverted ? to : from,
    max: inverted ? from : to,
    amenitySlugs,
    sort,
    page,
    view,
  };
}

export type CatalogFilters = ReturnType<typeof catalogFilters>;
export function catalogQuery(filters: CatalogFilters) {
  const query = new URLSearchParams();
  if (filters.term) query.set('q', filters.term);
  if (filters.city) query.set('cidade', filters.city);
  if (filters.state) query.set('uf', filters.state);
  if (filters.category) query.set('categoria', filters.category);
  if (filters.guests !== undefined)
    query.set('convidados', String(filters.guests));
  if (filters.min !== undefined) query.set('min', inputPrice(filters.min));
  if (filters.max !== undefined) query.set('max', inputPrice(filters.max));
  for (const slug of filters.amenitySlugs) query.append('comodidade', slug);
  if (filters.sort !== 'nome') query.set('ordem', filters.sort);
  if (filters.page > 1) query.set('pagina', String(filters.page));
  if (filters.view === 'mapa') query.set('vista', 'mapa');
  return query.size ? '?' + query.toString() : '';
}
export const publicSlug = z
  .string()
  .max(160)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const detailUrl = (slug: string, filters?: CatalogFilters) =>
  catalogPath +
  '/' +
  encodeURIComponent(slug) +
  (filters ? catalogQuery(filters) : '');
export const publicPhotoUrl = (slug: string, id: string) =>
  '/api/catalogo/espacos/' +
  encodeURIComponent(slug) +
  '/fotos/' +
  encodeURIComponent(id);
export function publicPlace(city: string | null, state: string | null) {
  return (
    [city, state].filter(Boolean).join(', ') || 'Localização não informada'
  );
}
