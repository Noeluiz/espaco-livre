import { and, eq } from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import { occupancies, reservations, spaces } from '../../server/db/schema';
import { activeOverlap, databaseCode, localMidnight } from './availability';
import { addDays, localToday } from './dates';
import type { BookingStatus } from './schema';

const samples = [
  {
    suffix: '011',
    slug: 'chacara-exemplo-serra',
    status: 'pending',
    shift: 7,
    days: 2,
    name: 'Lia Exemplo',
  },
  {
    suffix: '012',
    slug: 'chacara-exemplo-serra',
    status: 'confirmed',
    shift: 10,
    days: 1,
    name: 'Rui Exemplo',
  },
  {
    suffix: '013',
    slug: 'salao-exemplo-vale',
    status: 'completed',
    shift: -8,
    days: 1,
    name: 'Ana Exemplo',
  },
  {
    suffix: '014',
    slug: 'salao-exemplo-vale',
    status: 'cancelled',
    shift: 9,
    days: 1,
    name: 'Caio Exemplo',
  },
  {
    suffix: '015',
    slug: 'salao-exemplo-vale',
    status: 'rejected',
    shift: 12,
    days: 1,
    name: 'Mira Exemplo',
  },
] satisfies {
  suffix: string;
  slug: string;
  status: BookingStatus;
  shift: number;
  days: number;
  name: string;
}[];

export async function seedBookingDemo(db: Database, now = new Date()) {
  for (const example of samples) {
    try {
      await db.transaction(async (tx) => {
        const [space] = await tx
          .select()
          .from(spaces)
          .where(and(eq(spaces.slug, example.slug), eq(spaces.isActive, true)));
        if (!space) return;
        const first = addDays(localToday(space.timeZone, now), example.shift);
        const end = addDays(first, example.days);
        const id = '40000000-0000-4000-8000-000000000' + example.suffix;
        if (example.status === 'confirmed' || example.status === 'completed') {
          const [busy] = await tx
            .select({ id: occupancies.id })
            .from(occupancies)
            .where(activeOverlap(space.id, first, end, space.timeZone));
          if (busy) return;
        }
        const [created] = await tx
          .insert(reservations)
          .values({
            id,
            spaceId: space.id,
            customerName: example.name,
            customerEmail: 'reserva-' + example.suffix + '@example.test',
            customerPhone: '+55 11 00000-0000',
            eventType: 'Encontro familiar',
            guestCount: Math.min(space.capacity, 18),
            startsAt: localMidnight(first, space.timeZone),
            endsAt: localMidnight(end, space.timeZone),
            bookedDays: example.days,
            dailyPriceCents: space.priceCents,
            priceCents: space.priceCents * example.days,
            notes: 'Solicitação fictícia para demonstração.',
          })
          .onConflictDoNothing({ target: reservations.id })
          .returning({ id: reservations.id });
        if (!created || example.status === 'pending') return;
        if (example.status === 'completed')
          await tx
            .update(reservations)
            .set({ status: 'confirmed' })
            .where(eq(reservations.id, id));
        await tx
          .update(reservations)
          .set({ status: example.status })
          .where(eq(reservations.id, id));
      });
    } catch (error) {
      if (databaseCode(error) !== '23P01') throw error;
    }
  }
  const [space] = await db
    .select({ id: spaces.id, zone: spaces.timeZone })
    .from(spaces)
    .where(
      and(eq(spaces.slug, 'chacara-exemplo-serra'), eq(spaces.isActive, true)),
    );
  if (space) {
    const first = addDays(localToday(space.zone, now), 13);
    await db
      .insert(occupancies)
      .values({
        id: '60000000-0000-4000-8000-000000000011',
        spaceId: space.id,
        startsAt: localMidnight(first, space.zone),
        endsAt: localMidnight(addDays(first, 2), space.zone),
        reason: 'Manutenção de demonstração',
      })
      .onConflictDoNothing();
  }
}
