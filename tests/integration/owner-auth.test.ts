import { randomBytes, randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from 'vitest';
import { createOwnerAuth } from '../../src/server/auth/engine';
import { handleOwnerAuth } from '../../src/server/auth/http';
import { ownerRequestRetryAfter } from '../../src/server/auth/rate-limit';
import {
  findOwnerReservation,
  findOwnerSpace,
  listOwnerSpaces,
  readOwner,
} from '../../src/server/auth/owners';
import {
  demoOwners,
  provisionDemoOwners,
} from '../../src/server/auth/provision-demo';
import {
  authAccounts,
  authLoginAttempts,
  authSessions,
  users,
} from '../../src/server/db/schema';
import { seedDevelopment } from '../../src/server/db/seed';
import { openScratchDatabase } from '../support/postgres';

const origin = 'http://127.0.0.1:3114';
const settings = {
  origin,
  secret: randomBytes(32).toString('base64url'),
  secureCookies: false,
};
const password = randomBytes(24).toString('base64url');
const credentials = { email: demoOwners[0], password };
let scratch: Awaited<ReturnType<typeof openScratchDatabase>>;
let auth: ReturnType<typeof createOwnerAuth>;

beforeAll(async () => {
  scratch = await openScratchDatabase();
  await migrate(scratch.db, { migrationsFolder: './drizzle' });
  await seedDevelopment(scratch.db);
  await provisionDemoOwners(scratch.db, password);
  auth = createOwnerAuth(scratch.db, settings);
});

beforeEach(async () => {
  await scratch.db.delete(authLoginAttempts);
});

afterAll(async () => {
  await scratch?.close();
});

function submit(
  body: unknown,
  options: {
    action?: string;
    originHeader?: string | null;
    cookie?: string;
    query?: string;
  } = {},
) {
  const action = options.action ?? 'sign-in';
  const headers = new Headers({ 'Content-Type': 'application/json' });
  if (options.originHeader !== null)
    headers.set('Origin', options.originHeader ?? origin);
  if (options.cookie) headers.set('Cookie', options.cookie);
  return handleOwnerAuth(
    new Request(origin + '/api/auth/' + action + (options.query ?? ''), {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }),
    action,
    { auth, db: scratch.db, settings },
  );
}

function cookies(response: Response) {
  return response.headers
    .getSetCookie()
    .map((line) => line.split(';')[0])
    .join('; ');
}

async function owner(cookie: string) {
  return readOwner(scratch.db, auth, new Headers({ cookie }));
}

describe('Autenticação de proprietários com PostgreSQL', () => {
  test('limita exportações concorrentes por proprietário sem afetar outras operações', async () => {
    const owner = randomUUID();
    const results = await Promise.all(
      Array.from({ length: 14 }, () =>
        ownerRequestRetryAfter(scratch.db, 'export', owner),
      ),
    );
    expect(results.filter((result) => result === null)).toHaveLength(12);
    expect(results.filter((result) => result !== null)).toHaveLength(2);
    expect(
      await ownerRequestRetryAfter(scratch.db, 'export', randomUUID()),
    ).toBeNull();
    expect(
      await ownerRequestRetryAfter(scratch.db, 'spaceWrite', owner),
    ).toBeNull();
  });

  test('autentica o proprietário e persiste uma sessão sem devolver o token no corpo', async () => {
    const response = await submit({
      email: '  SERRA@EXAMPLE.TEST  ',
      password,
    });
    expect(response.status).toBe(204);
    expect(response.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await response.text()).toBe('');
    const issued = response.headers.getSetCookie();
    expect(
      issued.some(
        (line) => /HttpOnly/iu.test(line) && /SameSite=Lax/iu.test(line),
      ),
    ).toBe(true);
    expect((await owner(cookies(response)))?.email).toBe(demoOwners[0]);
  });

  test('mantém Secure no cookie de uma origem HTTPS', async () => {
    const secureSettings = {
      ...settings,
      origin: 'https://espacolivre.example.test',
      secureCookies: true,
    };
    const secureAuth = createOwnerAuth(scratch.db, secureSettings);
    const response = await handleOwnerAuth(
      new Request(secureSettings.origin + '/api/auth/sign-in', {
        method: 'POST',
        headers: {
          Origin: secureSettings.origin,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      }),
      'sign-in',
      { auth: secureAuth, db: scratch.db, settings: secureSettings },
    );
    expect(response.status).toBe(204);
    expect(
      response.headers
        .getSetCookie()
        .some((line) => /HttpOnly/iu.test(line) && /;\s*Secure\b/iu.test(line)),
    ).toBe(true);
  });

  test('usa a mesma resposta para senha incorreta e e-mail desconhecido', async () => {
    const wrong = await submit({ ...credentials, password: randomUUID() });
    const unknown = await submit({
      email: 'desconhecido@example.test',
      password,
    });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(await wrong.json()).toEqual(await unknown.json());
  });

  test('rejeita entrada inválida, cadastro público e redirecionamento fornecido pelo cliente', async () => {
    expect((await submit({ email: 'sem-arroba', password })).status).toBe(400);
    expect(
      (
        await submit({
          ...credentials,
          callbackURL: 'https://fora.example.test/',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await submit(credentials, {
          query: '?next=https%3A%2F%2Ffora.example.test',
        })
      ).status,
    ).toBe(403);
    expect((await submit(credentials, { action: 'sign-up' })).status).toBe(404);
  });

  test('rejeita CSRF tanto no login como no logout', async () => {
    for (const originHeader of [
      'https://fora.example.test',
      'http://localhost:3114',
      'http://127.0.0.1:3000',
      null,
    ]) {
      expect((await submit(credentials, { originHeader })).status).toBe(403);
    }
    const cookie = cookies(await submit(credentials));
    expect(
      (
        await submit(
          {},
          {
            action: 'sign-out',
            originHeader: 'https://fora.example.test',
            cookie,
          },
        )
      ).status,
    ).toBe(403);
    expect((await owner(cookie))?.email).toBe(demoOwners[0]);
  });

  test('rejeita sessão ausente, inválida ou vencida', async () => {
    expect(await owner('')).toBeNull();
    const cookie = cookies(await submit(credentials));
    const session = await auth.api.getSession({
      headers: new Headers({ cookie }),
    });
    expect(Boolean(session)).toBe(true);
    const separator = cookie.indexOf('=');
    expect(
      await owner(cookie.slice(0, separator + 1) + randomUUID()),
    ).toBeNull();
    await scratch.db
      .update(authSessions)
      .set({ expiresAt: new Date(0) })
      .where(eq(authSessions.id, session!.session.id));
    expect(await owner(cookie)).toBeNull();
  });

  test('invalida no banco a sessão encerrada, mesmo com o cookie anterior', async () => {
    const cookie = cookies(await submit(credentials));
    expect((await owner(cookie))?.email).toBe(demoOwners[0]);
    const response = await submit({}, { action: 'sign-out', cookie });
    expect(response.status).toBe(204);
    expect(
      response.headers.getSetCookie().some((line) => /Max-Age=0/iu.test(line)),
    ).toBe(true);
    expect(await owner(cookie)).toBeNull();
  });

  test('recusa uma conta arquivada no novo login e na sessão já emitida', async () => {
    const cookie = cookies(await submit(credentials));
    const active = await owner(cookie);
    if (!active)
      throw new Error('Proprietário fictício indisponível para o teste.');

    await scratch.db
      .update(users)
      .set({ archivedAt: new Date() })
      .where(eq(users.id, active.id));
    try {
      expect(await owner(cookie)).toBeNull();
      const response = await submit(credentials);
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ code: 'invalid_credentials' });
    } finally {
      await scratch.db
        .update(users)
        .set({ archivedAt: null })
        .where(eq(users.id, active.id));
    }
  });

  test('limita tentativas concorrentes por e-mail e mantém os demais proprietários independentes', async () => {
    const responses = await Promise.all(
      Array.from({ length: 7 }, () =>
        submit({ ...credentials, password: randomUUID() }),
      ),
    );
    expect(responses.map(({ status }) => status).sort()).toEqual([
      401, 401, 401, 401, 401, 429, 429,
    ]);
    expect(
      responses
        .filter(({ status }) => status === 429)
        .every((response) => Number(response.headers.get('Retry-After')) > 0),
    ).toBe(true);
    expect((await submit({ email: demoOwners[1], password })).status).toBe(204);
  });

  test('isola os espaços e as reservas dos dois proprietários e limita os campos', async () => {
    const serra = await owner(cookies(await submit(credentials)));
    const vale = await owner(
      cookies(await submit({ email: demoOwners[1], password })),
    );
    if (!serra || !vale)
      throw new Error('Proprietários fictícios indisponíveis para o teste.');

    const [serraSpace] = await listOwnerSpaces(scratch.db, serra);
    const [valeSpace] = await listOwnerSpaces(scratch.db, vale);
    expect(
      await findOwnerSpace(scratch.db, serra, valeSpace.id),
    ).toBeUndefined();
    expect(
      await findOwnerSpace(scratch.db, vale, serraSpace.id),
    ).toBeUndefined();

    const firstReservation = '40000000-0000-4000-8000-000000000002';
    const secondReservation = '40000000-0000-4000-8000-000000000005';
    const permitted = await findOwnerReservation(
      scratch.db,
      serra,
      firstReservation,
    );
    expect(Object.keys(permitted ?? {}).sort()).toEqual([
      'endsAt',
      'id',
      'spaceId',
      'startsAt',
      'status',
    ]);
    expect(
      await findOwnerReservation(scratch.db, vale, secondReservation),
    ).toMatchObject({ status: 'completed' });
    expect(
      await findOwnerReservation(scratch.db, vale, firstReservation),
    ).toBeUndefined();
    expect(
      await findOwnerReservation(scratch.db, serra, secondReservation),
    ).toBeUndefined();
  });

  test('o provisionamento preserva os hashes e não grava a senha em texto puro', async () => {
    const read = () =>
      scratch.db
        .select({ id: authAccounts.id, password: authAccounts.password })
        .from(authAccounts)
        .orderBy(authAccounts.id);
    const before = await read();
    await provisionDemoOwners(
      scratch.db,
      randomBytes(24).toString('base64url'),
    );
    const after = await read();
    expect(after.length).toBe(2);
    expect(
      after.every(
        ({ password: hash }, index) =>
          Boolean(hash?.startsWith('$argon2id$v=19$m=19456,t=2,p=1$')) &&
          hash !== password &&
          hash === before[index].password,
      ),
    ).toBe(true);
  });
});
