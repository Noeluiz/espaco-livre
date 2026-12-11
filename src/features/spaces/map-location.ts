import '../../lib/zod';
import { z } from 'zod';

function coordinate(limit: number, name: string) {
  return z
    .string()
    .trim()
    .regex(/^[+-]?\d{1,3}(?:[.,]\d{1,10})?$/, 'Informe ' + name + '.')
    .transform((value) => Number(value.replace(',', '.')))
    .pipe(
      z
        .number()
        .min(-limit, 'Valor fora do intervalo.')
        .max(limit, 'Valor fora do intervalo.'),
    );
}

export const mapLocationInput = z
  .discriminatedUnion('enabled', [
    z.strictObject({
      enabled: z.literal(false),
      latitude: z.string().max(20),
      longitude: z.string().max(20),
    }),
    z.strictObject({
      enabled: z.literal(true),
      latitude: coordinate(90, 'a latitude'),
      longitude: coordinate(180, 'a longitude'),
    }),
  ])
  .transform((value) =>
    value.enabled
      ? {
          publicLatitude: Math.round(value.latitude * 10),
          publicLongitude: Math.round(value.longitude * 10),
        }
      : { publicLatitude: null, publicLongitude: null },
  );

export type MapLocationDraft = z.input<typeof mapLocationInput>;

export function publicPoint(latitude: number | null, longitude: number | null) {
  if (
    latitude === null ||
    longitude === null ||
    !Number.isInteger(latitude) ||
    !Number.isInteger(longitude) ||
    Math.abs(latitude) > 900 ||
    Math.abs(longitude) > 1800
  )
    return null;
  return { latitude: latitude / 10, longitude: longitude / 10 };
}
