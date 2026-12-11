import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { readAvailability } from '../../src/features/bookings/availability';
import { seedBookingDemo } from '../../src/features/bookings/demo-seed';
import {
  changeBookingStatus,
  createManualBlock,
  listBookings,
  occupancyMonth,
  ownerBooking,
  releaseManualBlock,
} from '../../src/features/bookings/owner';
import { bookingInput } from '../../src/features/bookings/schema';
import { submitBooking } from '../../src/features/bookings/submit';
import { connectDatabase } from '../../src/server/db/connection';
import { occupancies, reservations, spaces } from '../../src/server/db/schema';
import { seedDevelopment, seedManagedSpaces } from '../../src/server/db/seed';
import { openScratchDatabase } from '../support/postgres';

let scratch: Awaited<ReturnType<typeof openScratchDatabase>>;
const now = new Date('2032-01-01T01:00:00Z');
const slug = 'chacara-exemplo-serra';
const owner = '10000000-0000-4000-8000-000000000001';
const other = '10000000-0000-4000-8000-000000000002';
const space = '20000000-0000-4000-8000-000000000001';
const secret = 'chave-ficticia-de-teste';
const input = (start: string, end = start, suffix = randomUUID()) =>
  bookingInput.parse({
    start,
    end,
    fullName: 'Cliente Exemplo ' + suffix.slice(0, 8),
    email: suffix + '@example.test',
    phone: '(11) 00000-0000',
    guests: 18,
    eventType: 'Celebração',
    notes: 'Observação fictícia particular',
  });
const make = (data: ReturnType<typeof input>, key = randomUUID()) =>
  submitBooking(scratch.db, slug, key, data, secret, now);

beforeAll(async () => {
  scratch = await openScratchDatabase();
  await migrate(scratch.db, { migrationsFolder: './drizzle' });
  await seedDevelopment(scratch.db);
  await seedManagedSpaces(scratch.db);
});
afterAll(async () => scratch?.close());

test('persiste preço do espaço, datas locais e contato apenas para o dono', async () => {
  const data = input('2032-01-03', '2032-01-04');
  const sent = await make(data);
  expect(sent.receipt).toMatchObject({
    bookedDays: 2,
    priceCents: 170000,
    dailyPriceCents: 85000,
  });
  expect(JSON.stringify(sent)).not.toContain(data.email);
  const booking = await ownerBooking(scratch.db, owner, sent.receipt.id);
  expect(booking).toMatchObject({
    email: data.email,
    status: 'pending',
    guests: 18,
    start: data.start,
    end: data.end,
  });
  expect(booking?.endsAt.toISOString()).toBe('2032-01-05T03:00:00.000Z');
  expect(booking?.history.map(({ status }) => status)).toEqual(['pending']);
  expect(await ownerBooking(scratch.db, other, sent.receipt.id)).toBeNull();
  expect(
    (
      await listBookings(scratch.db, other, {
        q: data.fullName,
        order: 'recent',
        page: 1,
      })
    ).total,
  ).toBe(0);
  expect(
    (
      await listBookings(scratch.db, owner, {
        q: sent.receipt.id,
        order: 'recent',
        page: 1,
      })
    ).total,
  ).toBe(1);
  const calendar = await readAvailability(scratch.db, slug, now);
  expect(calendar.today).toBe('2031-12-31');
  expect(calendar.unavailable).not.toContain(data.start);
  expect(JSON.stringify(calendar)).not.toMatch(
    /particular|example\.test|customer|reservation/u,
  );
});

test('rejeita data passada, excesso de capacidade e espaço inativo', async () => {
  await expect(make(input('2031-12-30'))).rejects.toMatchObject({
    status: 400,
  });
  await expect(
    make({ ...input('2032-01-04'), guests: 81 }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    submitBooking(
      scratch.db,
      'espaco-inativo-exemplo',
      randomUUID(),
      input('2032-01-04'),
      secret,
      now,
    ),
  ).rejects.toMatchObject({ status: 404 });
  await scratch.db
    .update(spaces)
    .set({ isActive: false })
    .where(eq(spaces.id, space));
  try {
    await expect(make(input('2032-01-04'))).rejects.toMatchObject({
      status: 404,
    });
    await expect(readAvailability(scratch.db, slug, now)).rejects.toMatchObject(
      { status: 404 },
    );
  } finally {
    await scratch.db
      .update(spaces)
      .set({ isActive: true })
      .where(eq(spaces.id, space));
  }
});

test('reenvios concorrentes com a mesma chave preservam uma reserva e um histórico', async () => {
  const key = randomUUID();
  const data = input('2032-01-05');
  const requests = await Promise.all([make(data, key), make(data, key)]);
  expect(new Set(requests.map(({ receipt }) => receipt.id)).size).toBe(1);
  expect(requests.filter(({ repeated }) => repeated)).toHaveLength(1);
  const reference = requests[0].receipt.id;
  await expect(
    make({ ...data, notes: 'outro evento' }, key),
  ).rejects.toMatchObject({ status: 409 });
  await expect(make(data)).rejects.toMatchObject({ status: 409 });
  expect(
    (await ownerBooking(scratch.db, owner, reference))?.history,
  ).toHaveLength(1);
});

test('duas conexões independentes disputam confirmação e somente uma ocupa o período', async () => {
  const one = await make(input('2032-01-07', '2032-01-08'));
  const two = await make(input('2032-01-08', '2032-01-09'));
  const rival = connectDatabase(scratch.url);
  try {
    const results = await Promise.allSettled([
      changeBookingStatus(scratch.db, owner, one.receipt.id, 'confirmed', now),
      changeBookingStatus(rival.db, owner, two.receipt.id, 'confirmed', now),
    ]);
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(
      1,
    );
    const failure = results.find((result) => result.status === 'rejected');
    expect(failure?.reason).toMatchObject({ status: 409 });
    const confirmed =
      results[0].status === 'fulfilled' ? one.receipt.id : two.receipt.id;
    const pending =
      results[0].status === 'fulfilled' ? two.receipt.id : one.receipt.id;
    expect(
      (await ownerBooking(scratch.db, owner, pending))?.history.map(
        ({ status }) => status,
      ),
    ).toEqual(['pending']);
    expect(
      await scratch.db
        .select()
        .from(occupancies)
        .where(eq(occupancies.reservationId, pending)),
    ).toHaveLength(0);
    await expect(
      changeBookingStatus(scratch.db, other, confirmed, 'cancelled', now),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      changeBookingStatus(scratch.db, owner, confirmed, 'rejected', now),
    ).rejects.toMatchObject({ status: 409 });
    await expect(
      changeBookingStatus(scratch.db, owner, confirmed, 'completed', now),
    ).rejects.toMatchObject({ status: 409 });
    await changeBookingStatus(scratch.db, owner, confirmed, 'confirmed', now);
    expect(
      (await ownerBooking(scratch.db, owner, confirmed))?.history,
    ).toHaveLength(2);
    expect(
      (await readAvailability(scratch.db, slug, now)).unavailable,
    ).toContain('2032-01-08');
    await expect(make(input('2032-01-08'))).rejects.toMatchObject({
      status: 409,
    });
    await changeBookingStatus(scratch.db, owner, confirmed, 'cancelled', now);
    expect(
      (await readAvailability(scratch.db, slug, now)).unavailable,
    ).not.toContain('2032-01-08');
    await changeBookingStatus(scratch.db, owner, pending, 'confirmed', now);
  } finally {
    await rival.pool.end();
  }
});

test('reserva e bloqueio concorrentes arbitram no GiST e a liberação conserva a linha', async () => {
  const date = '2032-01-12';
  const request = await make(input(date));
  const blockId = randomUUID();
  const rival = connectDatabase(scratch.url);
  const block = {
    spaceId: space,
    start: date,
    end: date,
    reason: 'Manutenção fictícia',
  };
  try {
    const result = await Promise.allSettled([
      createManualBlock(scratch.db, owner, blockId, block, now),
      changeBookingStatus(
        rival.db,
        owner,
        request.receipt.id,
        'confirmed',
        now,
      ),
    ]);
    expect(result.filter(({ status }) => status === 'fulfilled')).toHaveLength(
      1,
    );
    expect(
      result.find((item) => item.status === 'rejected')?.reason,
    ).toMatchObject({ status: 409 });
    if (result[0].status === 'rejected') {
      await changeBookingStatus(
        scratch.db,
        owner,
        request.receipt.id,
        'cancelled',
        now,
      );
      await createManualBlock(scratch.db, owner, blockId, block, now);
    }
    await createManualBlock(scratch.db, owner, blockId, block, now);
    expect(
      (await occupancyMonth(scratch.db, owner, space, '2032-01')).some(
        ({ id, type }) => id === blockId && type === 'manual',
      ),
    ).toBe(true);
    await expect(
      occupancyMonth(scratch.db, other, space, '2032-01'),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      releaseManualBlock(scratch.db, other, blockId),
    ).rejects.toMatchObject({ status: 404 });
    expect(
      (await readAvailability(scratch.db, slug, now)).unavailable,
    ).toContain(date);
    await releaseManualBlock(scratch.db, owner, blockId);
    await releaseManualBlock(scratch.db, owner, blockId);
    expect(
      (await readAvailability(scratch.db, slug, now)).unavailable,
    ).not.toContain(date);
    const [row] = await scratch.db
      .select()
      .from(occupancies)
      .where(eq(occupancies.id, blockId));
    expect(row.releasedAt).toBeInstanceOf(Date);
  } finally {
    await rival.pool.end();
  }
});

test('rollback após o gatilho desfaz status, ocupação e histórico juntos', async () => {
  const data = await make(input('2032-01-14'));
  const id = data.receipt.id;
  await expect(
    scratch.db.transaction(async (tx) => {
      await tx
        .update(reservations)
        .set({ status: 'confirmed' })
        .where(eq(reservations.id, id));
      throw new Error('rollback do teste');
    }),
  ).rejects.toThrow('rollback do teste');
  expect(
    (await ownerBooking(scratch.db, owner, id))?.history.map(
      ({ status }) => status,
    ),
  ).toEqual(['pending']);
  expect(
    (await readAvailability(scratch.db, slug, now)).unavailable,
  ).not.toContain('2032-01-14');
  await changeBookingStatus(scratch.db, owner, id, 'confirmed', now);
  await changeBookingStatus(
    scratch.db,
    owner,
    id,
    'completed',
    new Date('2032-01-20T12:00:00Z'),
  );
  expect((await readAvailability(scratch.db, slug, now)).unavailable).toContain(
    '2032-01-14',
  );
});

test('limita abuso por contato e o seed de demonstração é idempotente', async () => {
  const email = 'limite@example.test';
  for (let i = 0; i < 6; i++)
    await make({ ...input('2032-02-' + (11 + i)), email });
  await expect(make({ ...input('2032-02-17'), email })).rejects.toMatchObject({
    status: 429,
  });
  const fixtureDay = new Date('2032-06-01T12:00:00Z');
  await seedBookingDemo(scratch.db, fixtureDay);
  await seedBookingDemo(scratch.db, fixtureDay);
  const result = await scratch.db.execute<{ total: number }>(
    sql`select count(*)::integer as total from ${reservations} where customer_email like 'reserva-%@example.test'`,
  );
  expect(result.rows[0]?.total).toBe(5);
});

test('cobra uma diária civil mesmo quando o dia local tem 25 horas', async () => {
  await scratch.db
    .update(spaces)
    .set({ timeZone: 'America/New_York' })
    .where(eq(spaces.id, space));
  try {
    const now = new Date('2027-11-06T12:00:00Z');
    const data = input('2027-11-07');
    const { receipt } = await submitBooking(
      scratch.db,
      slug,
      randomUUID(),
      data,
      secret,
      now,
    );
    const [entry] = await scratch.db
      .select({ starts: reservations.startsAt, ends: reservations.endsAt })
      .from(reservations)
      .where(eq(reservations.id, receipt.id));
    expect(receipt.bookedDays).toBe(1);
    expect((entry.ends.getTime() - entry.starts.getTime()) / 3_600_000).toBe(
      25,
    );
    await changeBookingStatus(scratch.db, owner, receipt.id, 'confirmed', now);
    const availability = await readAvailability(scratch.db, slug, now);
    expect(availability.unavailable).toContain('2027-11-07');
    expect(availability.unavailable).not.toContain('2027-11-08');
  } finally {
    await scratch.db
      .update(spaces)
      .set({ timeZone: 'America/Sao_Paulo' })
      .where(eq(spaces.id, space));
  }
});
