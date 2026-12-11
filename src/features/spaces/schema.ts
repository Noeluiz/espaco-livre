import '../../lib/zod';
import { z } from 'zod';
import { mapLocationInput } from './map-location';

export const spaceListPath = '/admin/espacos';
export const spaceWritePath = '/api/owner/spaces';
export const imagesPerSpace = 6;
export const imageMaxBytes = 4 * 1024 * 1024;
export const imageMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
export const spaceId = z.uuid();
export const states = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const;

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max, 'Use até ' + max + ' caracteres.');
const required = (max: number, message: string) =>
  optional(max).min(1, message);
const capacity = z
  .string()
  .trim()
  .regex(/^\d{1,10}$/, 'Informe um número inteiro maior que zero.')
  .transform(Number)
  .pipe(
    z
      .number()
      .int()
      .min(1, 'Informe uma capacidade maior que zero.')
      .max(
        2_147_483_647,
        'A capacidade excede o limite de 2.147.483.647 pessoas.',
      ),
  );

export const priceInReais = z
  .string()
  .trim()
  .regex(
    /^(?:\d{1,8}|\d{1,3}(?:\.\d{3}){1,2})(?:,\d{1,2})?$/,
    'Informe um valor em reais, como 1.250,50.',
  )
  .transform((value) => {
    const [reais, fraction = ''] = value.replaceAll('.', '').split(',');
    return Number(reais) * 100 + Number(fraction.padEnd(2, '0'));
  })
  .pipe(
    z
      .number()
      .int()
      .min(0, 'O preço não pode ser negativo.')
      .max(2_147_483_647, 'Informe uma diária de até R$ 21.474.836,47.'),
  );

const imageText = required(160, 'Descreva cada imagem.');
const imageOrder = z
  .array(
    z.discriminatedUnion('kind', [
      z.strictObject({
        kind: z.literal('stored'),
        id: spaceId,
        altText: imageText,
      }),
      z.strictObject({
        kind: z.literal('upload'),
        id: spaceId,
        altText: imageText,
      }),
    ]),
  )
  .max(imagesPerSpace, 'Adicione até seis imagens por espaço.')
  .refine(
    (images) => new Set(images.map(({ id }) => id)).size === images.length,
    'Cada imagem pode aparecer uma vez.',
  );

export const spaceInput = z.strictObject({
  name: required(120, 'Informe o nome do espaço.'),
  description: required(3000, 'Informe a descrição.'),
  category: optional(70),
  address: optional(220),
  city: required(100, 'Informe a cidade.'),
  state: z.enum(states, { error: 'Selecione o estado.' }),
  capacity,
  price: priceInReais,
  usageRules: optional(3000),
  isActive: z.boolean(),
  mapLocation: mapLocationInput.optional(),
  amenityIds: z
    .array(spaceId)
    .max(50, 'Selecione até 50 comodidades.')
    .refine(
      (ids) => new Set(ids).size === ids.length,
      'Selecione cada comodidade uma vez.',
    ),
  images: imageOrder,
  revision: z.string().min(1).max(64).nullable(),
});

export type SpaceDraft = z.input<typeof spaceInput>;
export type SpaceInput = z.output<typeof spaceInput>;
export type SpaceField = keyof SpaceDraft;
export type SpaceErrors = Partial<Record<SpaceField, string[]>>;

const statuses = z.enum(['todos', 'ativos', 'inativos']);
export type SpaceStatus = z.output<typeof statuses>;
export type SpaceFilters = {
  search: string;
  status: SpaceStatus;
  page: number;
};
export const spacePageSize = 8;

export function spaceFilters(
  query: Record<string, string | string[] | undefined>,
): SpaceFilters {
  const search = z.string().trim().max(120).catch('').parse(query.q);
  const status = statuses.catch('todos').parse(query.status);
  const page = z
    .string()
    .regex(/^\d{1,8}$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .catch(1)
    .parse(query.pagina);
  return { search, status, page };
}

export function spaceListUrl(filters: SpaceFilters) {
  const params = new URLSearchParams();
  if (filters.search) params.set('q', filters.search);
  if (filters.status !== 'todos') params.set('status', filters.status);
  if (filters.page > 1) params.set('pagina', String(filters.page));
  const query = params.toString();
  return query ? spaceListPath + '?' + query : spaceListPath;
}

export function spaceImageUrl(space: string, image: string) {
  return spaceWritePath + '/' + space + '/images/' + image;
}

export const formatSpacePrice = (priceCents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    priceCents / 100,
  );
