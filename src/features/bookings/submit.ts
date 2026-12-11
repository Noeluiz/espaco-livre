import { createHash, createHmac } from 'node:crypto';
import { and, eq, inArray, lt, sql } from 'drizzle-orm';
import { consumeRequestBucket } from '../../server/auth/rate-limit';
import type { Database } from '../../server/db/connection';
import {
  authLoginAttempts,
  occupancies,
  reservations,
  spaces,
} from '../../server/db/schema';
import { activeOverlap, BookingIssue, localMidnight } from './availability';
import { addDays, bookingHorizon, daysBetween, localToday } from './dates';
import type { BookingInput, BookingReply } from './schema';

const receipt = {
  id: reservations.id,
  bookedDays: reservations.bookedDays,
  dailyPriceCents: reservations.dailyPriceCents,
  priceCents: reservations.priceCents,
  submissionDigest: reservations.submissionDigest,
};

export async function submitBooking(
  db: Database,
  slug: string,
  key: string,
  input: BookingInput,
  secret: string,
  now = new Date(),
): Promise<{ receipt: BookingReply; repeated: boolean }> {
  const digest = createHash('sha256')
    .update(
      JSON.stringify([
        slug,
        input.start,
        input.end,
        input.fullName,
        input.email,
        input.phone,
        input.guests,
        input.eventType,
        input.notes,
      ]),
    )
    .digest('hex');
  const asReceipt = ({
    id,
    bookedDays,
    dailyPriceCents,
    priceCents,
  }: Pick<
    typeof reservations.$inferSelect,
    'id' | 'bookedDays' | 'dailyPriceCents' | 'priceCents'
  >) => {
    if (bookedDays === null || dailyPriceCents === null)
      throw new BookingIssue(409, 'Solicitação anterior indisponível.');
    return {
      id,
      bookedDays,
      dailyPriceCents,
      priceCents,
      start: input.start,
      end: input.end,
    };
  };
  const repeated = (
    existing: Parameters<typeof asReceipt>[0] & {
      submissionDigest: string | null;
    },
  ) => {
    if (existing.submissionDigest !== digest)
      throw new BookingIssue(
        409,
        'Este identificador já foi usado para outra solicitação.',
      );
    return { receipt: asReceipt(existing), repeated: true };
  };
  const [existing] = await db
    .select(receipt)
    .from(reservations)
    .where(eq(reservations.submissionKey, key));
  if (existing) return repeated(existing);

  const bucket = await consumeRequestBucket(db, 'booking:global', 120, 600);
  if (bucket.count === 1) {
    await db
      .delete(authLoginAttempts)
      .where(lt(authLoginAttempts.expiresAt, sql`now()`));
  }
  const enforce = (row: typeof bucket, limit: number) => {
    if (row.count > limit)
      throw new BookingIssue(
        429,
        'Limite temporário de solicitações. Aguarde alguns minutos.',
        undefined,
        Math.max(1, Math.ceil((row.expiresAt.getTime() - Date.now()) / 1000)),
      );
  };
  enforce(bucket, 120);
  const emailKey = createHmac('sha256', secret)
    .update('booking:' + input.email)
    .digest('hex');
  enforce(
    await consumeRequestBucket(db, 'booking:email:' + emailKey, 6, 600),
    6,
  );
  enforce(await consumeRequestBucket(db, 'booking:space:' + slug, 35, 600), 35);

  return db.transaction(async (tx) => {
    const [space] = await tx
      .select({
        id: spaces.id,
        capacity: spaces.capacity,
        dailyPriceCents: spaces.priceCents,
        zone: spaces.timeZone,
      })
      .from(spaces)
      .where(and(eq(spaces.slug, slug), eq(spaces.isActive, true)))
      .for('update');
    if (!space) throw new BookingIssue(404, 'Espaço indisponível.');
    const [duplicate] = await tx
      .select(receipt)
      .from(reservations)
      .where(eq(reservations.submissionKey, key));
    if (duplicate) return repeated(duplicate);
    const [sameRequest] = await tx
      .select({ id: reservations.id })
      .from(reservations)
      .where(
        and(
          eq(reservations.spaceId, space.id),
          eq(reservations.submissionDigest, digest),
          inArray(reservations.status, ['pending', 'confirmed']),
        ),
      )
      .limit(1);
    if (sameRequest)
      throw new BookingIssue(
        409,
        'Uma solicitação com esses dados já foi registrada.',
      );

    const today = localToday(space.zone, now);
    if (input.start < today || input.end >= addDays(today, bookingHorizon))
      throw new BookingIssue(
        400,
        'Selecione datas entre hoje e os próximos 365 dias.',
      );
    if (input.guests > space.capacity)
      throw new BookingIssue(
        400,
        'A quantidade de convidados excede a capacidade do espaço.',
        { guests: ['O espaço comporta até ' + space.capacity + ' pessoas.'] },
      );
    const end = addDays(input.end, 1);
    const [busy] = await tx
      .select({ id: occupancies.id })
      .from(occupancies)
      .where(activeOverlap(space.id, input.start, end, space.zone))
      .limit(1);
    if (busy)
      throw new BookingIssue(
        409,
        'O período ficou indisponível. Escolha outras datas.',
      );

    const bookedDays = daysBetween(input.start, end);
    const priceCents = bookedDays * space.dailyPriceCents;
    if (priceCents > 2_147_483_647)
      throw new BookingIssue(
        400,
        'O total excede o limite. Selecione um período menor.',
      );
    const [inserted] = await tx
      .insert(reservations)
      .values({
        spaceId: space.id,
        customerName: input.fullName,
        customerEmail: input.email,
        customerPhone: input.phone,
        notes: input.notes || null,
        guestCount: input.guests,
        eventType: input.eventType,
        bookedDays,
        dailyPriceCents: space.dailyPriceCents,
        priceCents,
        startsAt: localMidnight(input.start, space.zone),
        endsAt: localMidnight(end, space.zone),
        submissionKey: key,
        submissionDigest: digest,
      })
      .onConflictDoNothing({ target: reservations.submissionKey })
      .returning(receipt);
    if (inserted) return { receipt: asReceipt(inserted), repeated: false };
    const [concurrent] = await tx
      .select(receipt)
      .from(reservations)
      .where(eq(reservations.submissionKey, key));
    return repeated(concurrent);
  });
}
