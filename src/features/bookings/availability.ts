import { and, eq, isNull, sql, type SQLWrapper } from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import { occupancies, spaces } from '../../server/db/schema';
import { addDays, bookingHorizon, localToday } from './dates';

export class BookingIssue extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields?: Record<string, string[] | undefined>,
    readonly retryAfter?: number,
  ) {
    super(message);
  }
}

export function databaseCode(error: unknown): string | undefined {
  if (!error || typeof error !== 'object') return undefined;
  if ('code' in error && typeof error.code === 'string') return error.code;
  return 'cause' in error && error.cause !== error
    ? databaseCode(error.cause)
    : undefined;
}

export const localMidnight = (day: string, zone: string) =>
  sql<Date>`(${day}::date::timestamp AT TIME ZONE ${zone})`;

export const localDate = (instant: SQLWrapper, zone: string) =>
  sql<string>`to_char(${instant} AT TIME ZONE ${zone}, 'YYYY-MM-DD')`;

export const activeOverlap = (
  spaceId: string,
  start: string,
  exclusiveEnd: string,
  zone: string,
) =>
  and(
    eq(occupancies.spaceId, spaceId),
    isNull(occupancies.releasedAt),
    sql`tstzrange(${occupancies.startsAt}, ${occupancies.endsAt}, '[)') &&
        tstzrange(${localMidnight(start, zone)}, ${localMidnight(exclusiveEnd, zone)}, '[)')`,
  );

export async function readAvailability(
  db: Database,
  slug: string,
  now = new Date(),
) {
  return db.transaction(
    async (tx) => {
      const [space] = await tx
        .select({ id: spaces.id, zone: spaces.timeZone })
        .from(spaces)
        .where(and(eq(spaces.slug, slug), eq(spaces.isActive, true)));
      if (!space) throw new BookingIssue(404, 'Espaço indisponível.');
      const today = localToday(space.zone, now);
      const last = addDays(today, bookingHorizon - 1);
      const result = await tx.execute<{ day: string }>(sql`
      SELECT to_char(days.day, 'YYYY-MM-DD') AS day
      FROM generate_series(${today}::date::timestamp, ${last}::date::timestamp, interval '1 day') AS days(day)
      WHERE EXISTS (
        SELECT 1 FROM ${occupancies}
        WHERE ${occupancies.spaceId} = ${space.id}
          AND ${occupancies.releasedAt} IS NULL
          AND tstzrange(${occupancies.startsAt}, ${occupancies.endsAt}, '[)') &&
              tstzrange(days.day AT TIME ZONE ${space.zone},
                        (days.day + interval '1 day') AT TIME ZONE ${space.zone}, '[)')
      )
      ORDER BY days.day`);
      return { today, last, unavailable: result.rows.map(({ day }) => day) };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}
