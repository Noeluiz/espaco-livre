import { randomUUID } from 'node:crypto';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Pool, PoolClient } from 'pg';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import journal from '../../drizzle/meta/_journal.json';
import { localDatabaseUrl } from '../../src/server/db/config';
import { connectDatabase, type Database } from '../../src/server/db/connection';
import { seedDevelopment } from '../../src/server/db/seed';

const startsAt = '2027-02-10T10:00:00-03:00';
const endsAt = '2027-02-10T12:00:00-03:00';
const nextEnd = '2027-02-10T14:00:00-03:00';
const schemaMigrations = { migrationsFolder: './drizzle' };
const scratchName = 'espaco_livre_test_' + randomUUID().replaceAll('-', '');
const scratchIdentifier = '"' + scratchName + '"';
let admin: Pool | undefined;
let pool: Pool;
let db: Database;
let createdScratch = false;

beforeAll(async () => {
  const adminUrl = localDatabaseUrl(
    'TEST_DATABASE_URL',
    process.env.TEST_DATABASE_URL,
  );
  admin = connectDatabase(adminUrl).pool;

  const identity = await admin.query(
    'SELECT current_database() AS db, current_user AS role',
  );
  expect(identity.rows[0]).toEqual({ db: 'postgres', role: 'espaco_livre' });

  // Identificadores não aceitam parâmetros SQL. O único nome interpolado é gerado acima.
  await admin.query(
    'CREATE DATABASE ' + scratchIdentifier + ' TEMPLATE template0',
  );
  createdScratch = true;
  const scratchUrl = new URL(adminUrl);
  scratchUrl.pathname = '/' + scratchName;
  ({ db, pool } = connectDatabase(scratchUrl));

  const empty = await pool.query(
    "SELECT to_regclass('public.reservations') AS relation",
  );
  expect(empty.rows[0].relation).toBeNull();
  await migrate(db, schemaMigrations);
});

afterAll(async () => {
  try {
    await pool?.end();
    if (createdScratch)
      await admin?.query('DROP DATABASE ' + scratchIdentifier);
  } finally {
    await admin?.end();
  }
});

async function createOwner() {
  const email = randomUUID() + '@example.test';
  const result = await pool.query<{ id: string }>(
    'INSERT INTO users (name, email) VALUES ($1, $2) RETURNING id',
    ['Dono Fictício', email],
  );
  return { id: result.rows[0].id, email };
}

async function createSpace(ownerId: string) {
  const slug = 'espaco-' + randomUUID();
  const result = await pool.query<{ id: string }>(
    `INSERT INTO spaces (owner_id, slug, name, description, capacity, price_cents)
     VALUES ($1, $2, $3, $4, 30, 15000) RETURNING id`,
    [ownerId, slug, 'Espaço Fictício', 'Somente para testes'],
  );
  return { id: result.rows[0].id, slug };
}

async function fixture() {
  const owner = await createOwner();
  return createSpace(owner.id);
}

async function request(space: string, start = startsAt, end = endsAt) {
  const result = await pool.query<{ id: string }>(
    `INSERT INTO reservations (space_id, customer_name, customer_email, starts_at, ends_at, price_cents)
     VALUES ($1, $2, $3, $4, $5, 15000) RETURNING id`,
    [space, 'Visitante Fictício', 'visitante@example.test', start, end],
  );
  return result.rows[0].id;
}

const confirmSql =
  "UPDATE reservations SET status = 'confirmed' WHERE id = $1 RETURNING status";
const blockSql =
  'INSERT INTO occupancies (space_id, starts_at, ends_at, reason) VALUES ($1, $2, $3, $4) RETURNING id';

function statusChange(id: string, status: string) {
  return pool.query(
    'UPDATE reservations SET status = $2 WHERE id = $1 RETURNING status',
    [id, status],
  );
}

async function history(id: string) {
  const result = await pool.query(
    'SELECT previous_status, status FROM reservation_status_history WHERE reservation_id = $1 ORDER BY id',
    [id],
  );
  return result.rows;
}

async function activeOccupancies(space: string) {
  const result = await pool.query<{ reservation_id: string | null }>(
    'SELECT reservation_id FROM occupancies WHERE space_id = $1 AND released_at IS NULL ORDER BY starts_at',
    [space],
  );
  return result.rows.map(({ reservation_id }) => reservation_id);
}

async function checkConcurrent(
  hold: (client: PoolClient) => Promise<unknown>,
  contend: (client: PoolClient) => Promise<unknown>,
  finish: 'COMMIT' | 'ROLLBACK',
) {
  const first = await pool.connect();
  const second = await pool.connect();
  try {
    for (const client of [first, second]) {
      await client.query('BEGIN');
      await client.query("SET LOCAL statement_timeout = '8s'");
    }
    const left = await first.query<{ pid: number }>(
      'SELECT pg_backend_pid() AS pid',
    );
    const right = await second.query<{ pid: number }>(
      'SELECT pg_backend_pid() AS pid',
    );
    const blocker = left.rows[0].pid;
    const waiting = right.rows[0].pid;
    expect(blocker).not.toBe(waiting);

    await hold(first);
    const attempt = contend(second).then(
      () => ({ applied: true }),
      (error: unknown) => ({ applied: false, error }),
    );
    await expect
      .poll(
        async () => {
          const state = await first.query<{ blocked: boolean }>(
            'SELECT $1::integer = ANY(pg_blocking_pids($2::integer)) AS blocked',
            [blocker, waiting],
          );
          return state.rows[0].blocked;
        },
        { timeout: 4_000 },
      )
      .toBe(true);

    await first.query(finish);
    const result = await attempt;
    await second.query(result.applied ? 'COMMIT' : 'ROLLBACK');
    return result;
  } finally {
    try {
      await first.query('ROLLBACK');
    } finally {
      try {
        await second.query('ROLLBACK');
      } finally {
        first.release();
        second.release();
      }
    }
  }
}

describe('PostgreSQL do EspaçoLivre', () => {
  test('aplica e reexecuta as migrations em uma base que começou vazia', async () => {
    const tables = await pool.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename",
    );
    expect(tables.rows.map(({ tablename }) => tablename)).toEqual(
      expect.arrayContaining([
        'amenities',
        'occupancies',
        'payments',
        'reservation_status_history',
        'reservations',
        'space_amenities',
        'space_images',
        'spaces',
        'users',
      ]),
    );
    const rule = await pool.query(
      `SELECT extversion, pg_get_constraintdef(oid) AS definition
       FROM pg_constraint CROSS JOIN (SELECT extversion FROM pg_extension WHERE extname = 'btree_gist') ext
       WHERE conname = 'occupancies_no_overlap'`,
    );
    expect(rule.rows[0]?.definition).toMatch(
      /EXCLUDE USING gist.*tstzrange.*\[\)/u,
    );
    await migrate(db, schemaMigrations);
    const applied = await pool.query(
      'SELECT count(*)::int AS total FROM drizzle.__drizzle_migrations',
    );
    expect(applied.rows[0].total).toBe(journal.entries.length);
  });

  test('recusa referências órfãs de espaço, reserva e pagamento', async () => {
    const unknown = randomUUID();
    await expect(createSpace(unknown)).rejects.toMatchObject({ code: '23503' });
    await expect(request(unknown)).rejects.toMatchObject({ code: '23503' });
    await expect(
      pool.query(
        "INSERT INTO payments (reservation_id, amount_cents, method, paid_at) VALUES ($1, 500, 'pix', now())",
        [unknown],
      ),
    ).rejects.toMatchObject({ code: '23503' });
  });

  test('impõe unicidade de e-mail, slug e comodidades por espaço', async () => {
    const owner = await createOwner();
    const space = await createSpace(owner.id);
    await expect(
      pool.query('INSERT INTO users (name, email) VALUES ($1, $2)', [
        'Duplicado',
        owner.email.toUpperCase(),
      ]),
    ).rejects.toMatchObject({
      code: '23505',
      constraint: 'users_email_lower_uidx',
    });
    await expect(
      pool.query(
        "INSERT INTO spaces (owner_id, slug, name, description, capacity, price_cents) VALUES ($1, $2, 'Duplicado', 'Teste', 10, 100)",
        [owner.id, space.slug],
      ),
    ).rejects.toMatchObject({ code: '23505' });
    const amenity = await pool.query<{ id: string }>(
      'INSERT INTO amenities (slug, name) VALUES ($1, $2) RETURNING id',
      ['amenity-' + randomUUID(), 'Comodidade de teste'],
    );
    const attach = () =>
      pool.query(
        'INSERT INTO space_amenities (space_id, amenity_id) VALUES ($1, $2)',
        [space.id, amenity.rows[0].id],
      );
    await attach();
    await expect(attach()).rejects.toMatchObject({ code: '23505' });
  });

  test('recusa intervalos iguais, invertidos ou infinitos e pagamento não positivo', async () => {
    const space = await fixture();
    await expect(request(space.id, startsAt, startsAt)).rejects.toMatchObject({
      code: '23514',
    });
    await expect(request(space.id, endsAt, startsAt)).rejects.toMatchObject({
      code: '23514',
    });
    await expect(request(space.id, startsAt, 'infinity')).rejects.toMatchObject(
      { code: '23514' },
    );
    await expect(
      pool.query(blockSql, [space.id, endsAt, startsAt, 'Bloqueio de teste']),
    ).rejects.toMatchObject({ code: '23514' });
    const reservation = await request(space.id);
    await expect(
      pool.query(
        "INSERT INTO payments (reservation_id, amount_cents, method, paid_at) VALUES ($1, 0, 'pix', now())",
        [reservation],
      ),
    ).rejects.toMatchObject({
      code: '23514',
      constraint: 'payments_amount_positive',
    });
  });

  test('aceita reservas adjacentes no mesmo espaço', async () => {
    const space = await fixture();
    const first = await request(space.id);
    const second = await request(space.id, endsAt, nextEnd);
    await pool.query(confirmSql, [first]);
    await pool.query(confirmSql, [second]);
    expect(await activeOccupancies(space.id)).toEqual([first, second]);
  });

  test('permite pendências sobrepostas e rejeita a segunda confirmação no mesmo espaço', async () => {
    const space = await fixture();
    const first = await request(space.id);
    const second = await request(space.id);
    expect(await activeOccupancies(space.id)).toEqual([]);
    await pool.query(confirmSql, [first]);
    await expect(pool.query(confirmSql, [second])).rejects.toMatchObject({
      code: '23P01',
      constraint: 'occupancies_no_overlap',
    });
    expect(await activeOccupancies(space.id)).toEqual([first]);
    expect(await history(second)).toEqual([
      { previous_status: null, status: 'pending' },
    ]);
  });

  test('aceita o mesmo período em espaços diferentes', async () => {
    const owner = await createOwner();
    const firstSpace = await createSpace(owner.id);
    const secondSpace = await createSpace(owner.id);
    const first = await request(firstSpace.id);
    const second = await request(secondSpace.id);
    await pool.query(confirmSql, [first]);
    await pool.query(confirmSql, [second]);
    expect(await activeOccupancies(firstSpace.id)).toEqual([first]);
    expect(await activeOccupancies(secondSpace.id)).toEqual([second]);
  });

  test('bloqueia conflitos nos dois sentidos e preserva o bloqueio liberado', async () => {
    const space = await fixture();
    const reservation = await request(space.id);
    const params = [space.id, startsAt, endsAt, 'Manutenção fictícia'];
    const block = await pool.query<{ id: string }>(blockSql, params);
    const blockId = block.rows[0].id;
    await expect(pool.query(confirmSql, [reservation])).rejects.toMatchObject({
      code: '23P01',
    });
    await expect(
      pool.query('DELETE FROM occupancies WHERE id = $1', [blockId]),
    ).rejects.toMatchObject({ code: '23514' });
    await pool.query(
      'UPDATE occupancies SET released_at = now() WHERE id = $1',
      [blockId],
    );
    await pool.query(confirmSql, [reservation]);
    await expect(pool.query(blockSql, params)).rejects.toMatchObject({
      code: '23P01',
    });
    const saved = await pool.query(
      'SELECT released_at IS NOT NULL AS released FROM occupancies WHERE id = $1',
      [blockId],
    );
    expect(saved.rows).toEqual([{ released: true }]);
  });

  test('cancela, libera o período e conserva a reserva e seu histórico', async () => {
    const space = await fixture();
    const released = await request(space.id);
    const successor = await request(space.id);
    await pool.query(confirmSql, [released]);
    await statusChange(released, 'cancelled');
    await pool.query(confirmSql, [successor]);
    expect(await activeOccupancies(space.id)).toEqual([successor]);
    expect(await history(released)).toEqual([
      { previous_status: null, status: 'pending' },
      { previous_status: 'pending', status: 'confirmed' },
      { previous_status: 'confirmed', status: 'cancelled' },
    ]);
    await expect(
      pool.query('DELETE FROM reservations WHERE id = $1', [released]),
    ).rejects.toMatchObject({ code: '23001' });
    await expect(
      pool.query(
        'DELETE FROM reservation_status_history WHERE reservation_id = $1',
        [released],
      ),
    ).rejects.toMatchObject({ code: '23514' });
  });

  test('rejeita transições inválidas e protege a ocupação mantida por uma reserva concluída', async () => {
    const space = await fixture();
    const reservation = await request(space.id);
    await expect(statusChange(reservation, 'completed')).rejects.toMatchObject({
      code: '23514',
    });
    await expect(
      pool.query(
        'INSERT INTO occupancies (space_id, reservation_id, starts_at, ends_at) VALUES ($1, $2, $3, $4)',
        [space.id, reservation, startsAt, endsAt],
      ),
    ).rejects.toMatchObject({
      code: '23514',
      constraint: 'occupancies_match_reservation',
    });
    await pool.query(confirmSql, [reservation]);
    await statusChange(reservation, 'completed');
    await expect(statusChange(reservation, 'cancelled')).rejects.toMatchObject({
      code: '23514',
    });
    await expect(
      pool.query('DELETE FROM occupancies WHERE reservation_id = $1', [
        reservation,
      ]),
    ).rejects.toMatchObject({
      code: '23514',
      constraint: 'occupancies_preserve_source',
    });
    await expect(
      pool.query('UPDATE reservations SET ends_at = $2 WHERE id = $1', [
        reservation,
        nextEnd,
      ]),
    ).rejects.toMatchObject({
      code: '23514',
      constraint: 'reservations_period_immutable',
    });
    expect(await activeOccupancies(space.id)).toEqual([reservation]);
  });

  test('em duas conexões concorrentes, só uma confirmação conflitante é efetivada', async () => {
    const space = await fixture();
    const winner = await request(space.id);
    const runnerUp = await request(space.id);
    const result = await checkConcurrent(
      (client) => client.query(confirmSql, [winner]),
      (client) => client.query(confirmSql, [runnerUp]),
      'COMMIT',
    );
    expect(result).toMatchObject({
      applied: false,
      error: { code: '23P01', constraint: 'occupancies_no_overlap' },
    });
    expect(await activeOccupancies(space.id)).toEqual([winner]);
    expect(await history(runnerUp)).toEqual([
      { previous_status: null, status: 'pending' },
    ]);
  });

  test('um bloqueio manual concorrente impede a confirmação após efetivar a transação', async () => {
    const space = await fixture();
    const reservation = await request(space.id);
    const result = await checkConcurrent(
      (client) =>
        client.query(blockSql, [
          space.id,
          startsAt,
          endsAt,
          'Evento particular',
        ]),
      (client) => client.query(confirmSql, [reservation]),
      'COMMIT',
    );
    expect(result).toMatchObject({ applied: false, error: { code: '23P01' } });
    expect(await activeOccupancies(space.id)).toEqual([null]);
  });

  test('rollback desfaz status, histórico e pagamento e libera a confirmação que aguardava', async () => {
    const space = await fixture();
    const reverted = await request(space.id);
    const successor = await request(space.id);
    const result = await checkConcurrent(
      async (client) => {
        await client.query(confirmSql, [reverted]);
        await client.query(
          "INSERT INTO payments (reservation_id, amount_cents, method, paid_at) VALUES ($1, 500, 'pix', now())",
          [reverted],
        );
      },
      (client) => client.query(confirmSql, [successor]),
      'ROLLBACK',
    );
    expect(result).toEqual({ applied: true });
    expect(await activeOccupancies(space.id)).toEqual([successor]);
    expect(await history(reverted)).toEqual([
      { previous_status: null, status: 'pending' },
    ]);
    const payment = await pool.query(
      'SELECT id FROM payments WHERE reservation_id = $1',
      [reverted],
    );
    expect(payment.rows).toEqual([]);
  });

  test('reexecuta o seed sem duplicar registros nem sobrescrever uma edição', async () => {
    const counts = async () =>
      (
        await pool.query(`
      SELECT (SELECT count(*) FROM users)::int AS users,
        (SELECT count(*) FROM spaces)::int AS spaces,
        (SELECT count(*) FROM space_images)::int AS images,
        (SELECT count(*) FROM amenities)::int AS amenities,
        (SELECT count(*) FROM space_amenities)::int AS links,
        (SELECT count(*) FROM reservations)::int AS reservations,
        (SELECT count(*) FROM occupancies)::int AS occupancies,
        (SELECT count(*) FROM payments)::int AS payments,
        (SELECT count(*) FROM reservation_status_history)::int AS history
    `)
      ).rows[0];
    const before = await counts();
    await seedDevelopment(db);
    const once = await counts();
    expect(once).toEqual({
      users: before.users + 2,
      spaces: before.spaces + 2,
      images: before.images + 2,
      amenities: before.amenities + 3,
      links: before.links + 4,
      reservations: before.reservations + 5,
      occupancies: before.occupancies + 4,
      payments: before.payments + 2,
      history: before.history + 11,
    });
    const slug = 'chacara-exemplo-serra';
    await pool.query('UPDATE spaces SET capacity = 86 WHERE slug = $1', [slug]);
    await seedDevelopment(db);
    expect(await counts()).toEqual(once);
    const edited = await pool.query(
      'SELECT capacity FROM spaces WHERE slug = $1',
      [slug],
    );
    expect(edited.rows).toEqual([{ capacity: 86 }]);
  });
});
