import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNull,
  lt,
  or,
  sql,
} from 'drizzle-orm';
import { z } from 'zod';
import { referenceSuffix, reservationIdFromReference } from './reference';
import type { Database } from '../../server/db/connection';
import {
  occupancies,
  reservations,
  reservationStatusHistory,
  spaces,
} from '../../server/db/schema';
import {
  BookingIssue,
  databaseCode,
  localDate,
  localMidnight,
} from './availability';
import {
  addDays,
  bookingHorizon,
  localToday,
  moveMonth,
  validCalendarDay,
} from './dates';
import {
  bookingId,
  bookingStatuses,
  localDay,
  transitions,
  type BlockInput,
  type BookingStatus,
} from './schema';

const listSize = 12;
const direction = z.enum(['recent', 'old', 'start']);
export const monthInput = z
  .string()
  .refine((value) => validCalendarDay(value + '-01'));
export const ownerFilters = z
  .strictObject({
    q: z.string().trim().max(100).default(''),
    space: bookingId.optional(),
    status: z.enum(bookingStatuses).optional(),
    start: localDay.optional(),
    end: localDay.optional(),
    order: direction.default('recent'),
    page: z.number().int().min(1).max(100_000).default(1),
  })
  .refine(
    ({ start, end }) => !start || !end || start <= end,
    'Informe um intervalo de filtro válido.',
  );

export async function bookingSpaces(db: Database, ownerId: string) {
  return db
    .select({ id: spaces.id, name: spaces.name, zone: spaces.timeZone })
    .from(spaces)
    .where(eq(spaces.ownerId, ownerId))
    .orderBy(asc(spaces.name), asc(spaces.id));
}

const row = {
  id: reservations.id,
  space: spaces.name,
  status: reservations.status,
  customerName: reservations.customerName,
  guests: reservations.guestCount,
  start: sql<string>`to_char(${reservations.startsAt} AT TIME ZONE ${spaces.timeZone}, 'YYYY-MM-DD')`,
  end: sql<string>`to_char((${reservations.endsAt} - interval '1 microsecond') AT TIME ZONE ${spaces.timeZone}, 'YYYY-MM-DD')`,
  priceCents: reservations.priceCents,
  date: reservations.createdAt,
};

export async function listBookings(
  db: Database,
  ownerId: string,
  filters: z.infer<typeof ownerFilters>,
) {
  const pattern = '%' + filters.q.replace(/[\\_%]/gu, '\\$&') + '%';
  const reference = referenceSuffix(filters.q);
  const referenceId = reservationIdFromReference(filters.q);
  const where = and(
    eq(spaces.ownerId, ownerId),
    filters.space ? eq(spaces.id, filters.space) : undefined,
    filters.status ? eq(reservations.status, filters.status) : undefined,
    filters.start
      ? sql`${reservations.endsAt} > (${filters.start}::date::timestamp AT TIME ZONE ${spaces.timeZone})`
      : undefined,
    filters.end
      ? sql`${reservations.startsAt} < (${addDays(filters.end, 1)}::date::timestamp AT TIME ZONE ${spaces.timeZone})`
      : undefined,
    filters.q
      ? or(
          sql`${reservations.id}::text ilike ${pattern}`,
          sql`${reservations.customerName} ilike ${pattern}`,
          referenceId ? eq(reservations.id, referenceId) : undefined,
          reference
            ? sql`right(${reservations.id}::text, 12) = ${reference}`
            : undefined,
        )
      : undefined,
  );
  const sort =
    filters.order === 'start'
      ? asc(reservations.startsAt)
      : filters.order === 'old'
        ? asc(reservations.createdAt)
        : desc(reservations.createdAt);
  return db.transaction(
    async (tx) => {
      const [{ count: total }] = await tx
        .select({ count: count() })
        .from(reservations)
        .innerJoin(spaces, eq(spaces.id, reservations.spaceId))
        .where(where);
      const totalPages = Math.max(1, Math.ceil(total / listSize));
      const page = Math.min(filters.page, totalPages);
      const entries = await tx
        .select(row)
        .from(reservations)
        .innerJoin(spaces, eq(spaces.id, reservations.spaceId))
        .where(where)
        .orderBy(sort, asc(reservations.id))
        .limit(listSize)
        .offset((page - 1) * listSize);
      return {
        entries: entries.map((entry) => ({
          ...entry,
          date: entry.date.toISOString(),
        })),
        total,
        page,
        totalPages,
      };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}
export type BookingList = Awaited<ReturnType<typeof listBookings>>;

export async function ownerBooking(db: Database, ownerId: string, id: string) {
  return db.transaction(
    async (tx) => {
      const [entry] = await tx
        .select({
          ...row,
          email: reservations.customerEmail,
          phone: reservations.customerPhone,
          notes: reservations.notes,
          eventType: reservations.eventType,
          dailyPriceCents: reservations.dailyPriceCents,
          bookedDays: reservations.bookedDays,
          endsAt: reservations.endsAt,
        })
        .from(reservations)
        .innerJoin(spaces, eq(spaces.id, reservations.spaceId))
        .where(and(eq(spaces.ownerId, ownerId), eq(reservations.id, id)));
      if (!entry) return null;
      const history = await tx
        .select({
          id: reservationStatusHistory.id,
          previous: reservationStatusHistory.previousStatus,
          status: reservationStatusHistory.status,
          createdAt: reservationStatusHistory.createdAt,
        })
        .from(reservationStatusHistory)
        .where(eq(reservationStatusHistory.reservationId, id))
        .orderBy(desc(reservationStatusHistory.id));
      return { ...entry, history };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}

export async function changeBookingStatus(
  db: Database,
  ownerId: string,
  id: string,
  status: BookingStatus,
  now = new Date(),
) {
  try {
    return await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ status: reservations.status, endsAt: reservations.endsAt })
        .from(reservations)
        .innerJoin(spaces, eq(spaces.id, reservations.spaceId))
        .where(and(eq(reservations.id, id), eq(spaces.ownerId, ownerId)))
        .for('update', { of: reservations });
      if (!current) throw new BookingIssue(404, 'Reserva não encontrada.');
      if (current.status === status) return { status };
      if (!transitions[current.status].includes(status))
        throw new BookingIssue(
          409,
          'A reserva já mudou ou essa transição não é permitida.',
        );
      if (status === 'confirmed' && current.endsAt <= now)
        throw new BookingIssue(409, 'O período solicitado já terminou.');
      if (status === 'completed' && current.endsAt > now)
        throw new BookingIssue(
          409,
          'A reserva só pode ser concluída após o fim do período.',
        );
      await tx
        .update(reservations)
        .set({ status })
        .where(eq(reservations.id, id));
      return { status };
    });
  } catch (error) {
    if (databaseCode(error) === '23P01')
      throw new BookingIssue(
        409,
        'Existe uma reserva confirmada ou um bloqueio nesse período. A solicitação permanece pendente.',
      );
    throw error;
  }
}

export async function createManualBlock(
  db: Database,
  ownerId: string,
  id: string,
  input: BlockInput,
  now = new Date(),
) {
  try {
    return await db.transaction(async (tx) => {
      const [space] = await tx
        .select({ zone: spaces.timeZone })
        .from(spaces)
        .where(and(eq(spaces.id, input.spaceId), eq(spaces.ownerId, ownerId)))
        .for('no key update');
      if (!space) throw new BookingIssue(404, 'Espaço não encontrado.');
      const endDate = addDays(input.end, 1);
      const [existing] = await tx
        .select({
          matches: sql<boolean>`${occupancies.spaceId} = ${input.spaceId} AND ${occupancies.reservationId} IS NULL AND
          ${occupancies.reason} = ${input.reason} AND ${occupancies.startsAt} = ${localMidnight(input.start, space.zone)} AND
          ${occupancies.endsAt} = ${localMidnight(endDate, space.zone)}`,
        })
        .from(occupancies)
        .where(eq(occupancies.id, id));
      if (existing) {
        if (existing.matches) return { id };
        throw new BookingIssue(
          409,
          'Este identificador já foi usado para outro bloqueio.',
        );
      }

      const today = localToday(space.zone, now);
      if (input.start < today || input.end >= addDays(today, bookingHorizon))
        throw new BookingIssue(
          400,
          'Selecione datas entre hoje e os próximos 365 dias.',
        );
      const [created] = await tx
        .insert(occupancies)
        .values({
          id,
          spaceId: input.spaceId,
          reason: input.reason,
          startsAt: localMidnight(input.start, space.zone),
          endsAt: localMidnight(endDate, space.zone),
        })
        .onConflictDoNothing({ target: occupancies.id })
        .returning({ id: occupancies.id });
      if (!created)
        throw new BookingIssue(
          409,
          'Este identificador já foi usado para outro bloqueio.',
        );
      return created;
    });
  } catch (error) {
    if (databaseCode(error) === '23P01')
      throw new BookingIssue(
        409,
        'Existe uma reserva confirmada ou outro bloqueio nesse período.',
      );
    throw error;
  }
}

export async function releaseManualBlock(
  db: Database,
  ownerId: string,
  id: string,
) {
  const authorized = and(
    eq(occupancies.id, id),
    isNull(occupancies.reservationId),
    inArray(
      occupancies.spaceId,
      db
        .select({ id: spaces.id })
        .from(spaces)
        .where(eq(spaces.ownerId, ownerId)),
    ),
  );
  const [released] = await db
    .update(occupancies)
    .set({ releasedAt: sql`now()` })
    .where(and(authorized, isNull(occupancies.releasedAt)))
    .returning({ id: occupancies.id });
  if (released) return released;
  const [block] = await db
    .select({ id: occupancies.id })
    .from(occupancies)
    .where(authorized);
  if (!block) throw new BookingIssue(404, 'Bloqueio não encontrado.');
  return block;
}

export type CalendarEvent = {
  id: string;
  label: string;
  type: 'manual' | 'pending' | 'confirmed' | 'completed';
  start: string;
  end: string;
};

export async function occupancyMonth(
  db: Database,
  ownerId: string,
  spaceId: string,
  month: string,
) {
  return db.transaction(
    async (tx): Promise<CalendarEvent[]> => {
      const [space] = await tx
        .select({ zone: spaces.timeZone })
        .from(spaces)
        .where(and(eq(spaces.id, spaceId), eq(spaces.ownerId, ownerId)));
      if (!space) throw new BookingIssue(404, 'Espaço não encontrado.');
      const start = month + '-01';
      const end = moveMonth(month, 1) + '-01';
      const [booked, manual] = await Promise.all([
        tx
          .select({
            id: reservations.id,
            label: reservations.customerName,
            type: reservations.status,
            start: localDate(reservations.startsAt, space.zone),
            end: sql<string>`to_char((${reservations.endsAt} - interval '1 microsecond') AT TIME ZONE ${space.zone}, 'YYYY-MM-DD')`,
          })
          .from(reservations)
          .where(
            and(
              eq(reservations.spaceId, spaceId),
              inArray(reservations.status, [
                'pending',
                'confirmed',
                'completed',
              ]),
              lt(reservations.startsAt, localMidnight(end, space.zone)),
              sql`${reservations.endsAt} > ${localMidnight(start, space.zone)}`,
            ),
          ),
        tx
          .select({
            id: occupancies.id,
            label: occupancies.reason,
            start: localDate(occupancies.startsAt, space.zone),
            end: sql<string>`to_char((${occupancies.endsAt} - interval '1 microsecond') AT TIME ZONE ${space.zone}, 'YYYY-MM-DD')`,
          })
          .from(occupancies)
          .where(
            and(
              eq(occupancies.spaceId, spaceId),
              isNull(occupancies.reservationId),
              isNull(occupancies.releasedAt),
              lt(occupancies.startsAt, localMidnight(end, space.zone)),
              sql`${occupancies.endsAt} > ${localMidnight(start, space.zone)}`,
            ),
          ),
      ]);
      return [
        ...booked.flatMap((item) =>
          item.type === 'cancelled' || item.type === 'rejected'
            ? []
            : [{ ...item, type: item.type }],
        ),
        ...manual.map((item) => ({
          ...item,
          label: item.label ?? 'Bloqueio manual',
          type: 'manual' as const,
        })),
      ].sort(
        (a, b) => a.start.localeCompare(b.start) || a.id.localeCompare(b.id),
      );
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}
