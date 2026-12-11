import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { localMidnight } from '../../src/features/bookings/availability';
import { dashboard } from '../../src/features/finance/dashboard';
import { listInput } from '../../src/features/finance/contracts';
import {
  financialReservation,
  recordPayment,
  reversePayment,
} from '../../src/features/finance/ledger';
import { exportFinance, financeList } from '../../src/features/finance/reports';
import { connectDatabase } from '../../src/server/db/connection';
import {
  occupancies,
  payments,
  reservations,
  spaces,
} from '../../src/server/db/schema';
import { seedDevelopment } from '../../src/server/db/seed';
import { openScratchDatabase } from '../support/postgres';

let scratch: Awaited<ReturnType<typeof openScratchDatabase>>;
const owner = '10000000-0000-4000-8000-000000000001';
const other = '10000000-0000-4000-8000-000000000002';
const space = '20000000-0000-4000-8000-000000000001';
const zone = 'America/Sao_Paulo';
const now = new Date('2032-07-01T12:00:00Z');
const amount = (amountCents: number, day = '2032-02-01') => ({
  amountCents,
  day,
  method: 'pix' as const,
  notes: 'Referência fictícia',
  reference: 'TESTE',
});

beforeAll(async () => {
  scratch = await openScratchDatabase();
  await migrate(scratch.db, { migrationsFolder: './drizzle' });
  await seedDevelopment(scratch.db);
});
afterAll(async () => scratch?.close());

async function reservation(
  data: {
    spaceId?: string;
    name?: string;
    agreed?: number;
    start?: string;
    end?: string;
    status?: 'confirmed' | 'cancelled' | 'rejected';
  } = {},
) {
  const [row] = await scratch.db
    .insert(reservations)
    .values({
      spaceId: data.spaceId ?? space,
      customerName: data.name ?? 'Cliente Fictício ' + randomUUID(),
      customerEmail: 'financeiro@example.test',
      priceCents: data.agreed ?? 100000,
      startsAt: localMidnight(data.start ?? '2032-02-01', zone),
      endsAt: localMidnight(data.end ?? '2032-02-02', zone),
    })
    .returning({ id: reservations.id });
  if (data.status)
    await scratch.db
      .update(reservations)
      .set({ status: data.status })
      .where(eq(reservations.id, row.id));
  return row.id;
}

test('registra parcial e integral, rejeita excesso e mantém o preço acordado após estorno', async () => {
  const id = await reservation();
  const first = await recordPayment(
    scratch.db,
    owner,
    id,
    randomUUID(),
    amount(25000),
    now,
  );
  expect(await financialReservation(scratch.db, owner, id)).toMatchObject({
    agreed: 100000,
    received: 25000,
    balance: 75000,
    situation: 'partial',
  });
  await expect(
    recordPayment(scratch.db, owner, id, randomUUID(), amount(75001), now),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    recordPayment(scratch.db, owner, id, randomUUID(), amount(-1), now),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    recordPayment(
      scratch.db,
      owner,
      id,
      randomUUID(),
      amount(100, '2032-07-02'),
      now,
    ),
  ).rejects.toMatchObject({ status: 400 });
  await recordPayment(scratch.db, owner, id, randomUUID(), amount(75000), now);
  expect(await financialReservation(scratch.db, owner, id)).toMatchObject({
    agreed: 100000,
    received: 100000,
    balance: 0,
    situation: 'paid',
  });
  const key = randomUUID();
  await reversePayment(
    scratch.db,
    owner,
    id,
    first.id,
    key,
    'Lançamento em duplicidade no extrato',
  );
  expect(
    await reversePayment(
      scratch.db,
      owner,
      id,
      first.id,
      key,
      'Lançamento em duplicidade no extrato',
    ),
  ).toMatchObject({ repeated: true });
  await expect(
    reversePayment(
      scratch.db,
      owner,
      id,
      first.id,
      randomUUID(),
      'Outro motivo',
    ),
  ).rejects.toMatchObject({ status: 409 });
  const audit = await financialReservation(scratch.db, owner, id);
  expect(audit).toMatchObject({
    agreed: 100000,
    received: 75000,
    balance: 25000,
  });
  expect(audit?.entries.find(({ id }) => id === first.id)).toMatchObject({
    amountCents: 25000,
    reason: 'Lançamento em duplicidade no extrato',
    reversedBy: 'Proprietária Exemplo Serra',
  });
  await expect(
    scratch.db
      .update(payments)
      .set({ amountCents: 1 })
      .where(eq(payments.id, first.id)),
  ).rejects.toThrow();
  await expect(
    scratch.db.delete(payments).where(eq(payments.id, first.id)),
  ).rejects.toThrow();
});

test('serializa pagamentos entre conexões independentes e recupera reenvios idempotentes', async () => {
  const id = await reservation();
  const rival = connectDatabase(scratch.url);
  try {
    const key = randomUUID();
    const same = await Promise.all([
      recordPayment(scratch.db, owner, id, key, amount(20000), now),
      recordPayment(rival.db, owner, id, key, amount(20000), now),
    ]);
    expect(same.filter(({ repeated }) => repeated)).toHaveLength(1);
    await expect(
      recordPayment(rival.db, owner, id, key, amount(10000), now),
    ).rejects.toMatchObject({ status: 409 });
    const requests = await Promise.allSettled([
      recordPayment(scratch.db, owner, id, randomUUID(), amount(50000), now),
      recordPayment(rival.db, owner, id, randomUUID(), amount(50000), now),
    ]);
    expect(
      requests.filter(({ status }) => status === 'fulfilled'),
    ).toHaveLength(1);
    expect(
      requests.find((item) => item.status === 'rejected')?.reason,
    ).toMatchObject({ status: 409 });
    const summary = await financialReservation(scratch.db, owner, id);
    expect(summary).toMatchObject({ received: 70000, balance: 30000 });
    expect(summary?.entries).toHaveLength(2);
    const direct = await Promise.allSettled(
      [scratch.pool, rival.pool].map((pool) =>
        pool.query(
          "INSERT INTO payments (reservation_id, amount_cents, method, paid_at) VALUES ($1, 20000, 'pix', now())",
          [id],
        ),
      ),
    );
    expect(direct.filter(({ status }) => status === 'fulfilled')).toHaveLength(
      1,
    );
    expect(
      direct.find((item) => item.status === 'rejected')?.reason,
    ).toMatchObject({ code: '23514', constraint: 'payments_balance_limit' });
    expect((await financialReservation(scratch.db, owner, id))?.received).toBe(
      90000,
    );
  } finally {
    await rival.pool.end();
  }
});

test('mantém o histórico do cancelamento e filtra a exportação com titularidade', async () => {
  const id = await reservation({
    name: ' =2+2; "Cliente"',
    start: '2032-03-20',
    end: '2032-03-21',
  });
  const { id: payment } = await recordPayment(
    scratch.db,
    owner,
    id,
    randomUUID(),
    amount(30000, '2032-03-19'),
    now,
  );
  await scratch.db
    .update(reservations)
    .set({ status: 'cancelled' })
    .where(eq(reservations.id, id));
  expect(await financialReservation(scratch.db, owner, id)).toMatchObject({
    received: 30000,
    balance: 70000,
    status: 'cancelled',
  });
  expect(await financialReservation(scratch.db, other, id)).toBeNull();
  await expect(
    recordPayment(scratch.db, other, id, randomUUID(), amount(1), now),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    reversePayment(
      scratch.db,
      other,
      id,
      payment,
      randomUUID(),
      'Motivo fictício',
    ),
  ).rejects.toMatchObject({ status: 404 });
  const filter = listInput.parse({
    q: id,
    view: 'movements',
    start: '2032-03-19',
    end: '2032-03-19',
    situation: 'partial',
  });
  expect((await financeList(scratch.db, owner, filter)).rows[0]).toMatchObject({
    cents: 30000,
    kind: 'receipt',
  });
  expect(
    (await financeList(scratch.db, owner, { ...filter, situation: 'paid' }))
      .total,
  ).toBe(0);
  expect(await exportFinance(scratch.db, owner, filter)).toContain(
    '"’ =2+2; ""Cliente"""',
  );
  expect(await exportFinance(scratch.db, other, filter)).not.toContain(id);
  expect(
    (
      await financeList(scratch.db, owner, {
        ...filter,
        start: '2032-03-20',
        end: '2032-03-20',
      })
    ).total,
  ).toBe(0);
});

test('agrega caixa líquido, exclui canceladas e recusadas da previsão e limita a ocupação à janela', async () => {
  const [item] = await scratch.db
    .insert(spaces)
    .values({
      ownerId: owner,
      slug: 'financeiro-teste',
      name: 'Espaço Financeiro Fictício',
      description: 'Exemplo',
      capacity: 20,
      priceCents: 100000,
    })
    .returning({ id: spaces.id });
  const previous = { start: '2032-04-21', end: '2032-04-30' };
  const current = { start: '2032-05-01', end: '2032-05-10' };
  const old = await reservation({
    spaceId: item.id,
    start: '2032-04-30',
    end: '2032-05-02',
    agreed: 50000,
    status: 'confirmed',
  });
  const active = await reservation({
    spaceId: item.id,
    start: '2032-05-03',
    end: '2032-05-05',
    agreed: 48000,
    status: 'confirmed',
  });
  const cancelled = await reservation({
    spaceId: item.id,
    start: '2032-05-08',
    end: '2032-05-09',
    status: 'cancelled',
  });
  await reservation({
    spaceId: item.id,
    start: '2032-05-09',
    end: '2032-05-10',
    status: 'rejected',
  });
  await reservation({
    spaceId: item.id,
    start: '2032-05-06',
    end: '2032-05-07',
  });
  await scratch.db.insert(occupancies).values({
    spaceId: item.id,
    reason: 'Manutenção fictícia',
    startsAt: localMidnight('2032-05-07', zone),
    endsAt: localMidnight('2032-05-09', zone),
  });
  await recordPayment(
    scratch.db,
    owner,
    old,
    randomUUID(),
    amount(20000, '2032-04-30'),
    now,
  );
  await recordPayment(
    scratch.db,
    owner,
    active,
    randomUUID(),
    amount(15000, '2032-05-04'),
    now,
  );
  await recordPayment(
    scratch.db,
    owner,
    cancelled,
    randomUUID(),
    amount(10000, '2032-05-06'),
    now,
  );
  const data = await dashboard(
    scratch.db,
    owner,
    item.id,
    current,
    previous,
    new Date('2032-05-01T12:00:00Z'),
  );
  expect(data.current).toMatchObject({
    received: 25000,
    expected: 48000,
    balance: 33000,
    active: 1,
    occupancy: 37.5,
    statuses: {
      pending: 1,
      confirmed: 1,
      cancelled: 1,
      rejected: 1,
      completed: 0,
    },
  });
  expect(data.previous).toMatchObject({
    received: 20000,
    expected: 50000,
    occupancy: 10,
  });
  expect(data.series.reduce((sum, row) => sum + row.received, 0)).toBe(25000);
  expect(data.upcoming.map(({ status }) => status)).toEqual([
    'confirmed',
    'pending',
  ]);
  expect(
    (await dashboard(scratch.db, other, item.id, current, previous)).current,
  ).toMatchObject({ received: 0, expected: 0, active: 0, occupancy: null });
  const [payment] = await scratch.db
    .select({ id: payments.id })
    .from(payments)
    .where(eq(payments.reservationId, active));
  await reversePayment(
    scratch.db,
    owner,
    active,
    payment.id,
    randomUUID(),
    'Estorno no período seguinte',
  );
  const cancellation = await scratch.db.execute<{ day: string }>(
    sql`SELECT to_char(now() at time zone ${zone}, 'YYYY-MM-DD') AS day`,
  );
  const day = cancellation.rows[0].day;
  const reversal = await dashboard(
    scratch.db,
    owner,
    item.id,
    { start: day, end: day },
    previous,
  );
  expect(reversal.current.received).toBe(-15000);
  expect(
    (await dashboard(scratch.db, owner, item.id, current, previous)).current,
  ).toMatchObject({ received: 25000, balance: 48000 });
});
