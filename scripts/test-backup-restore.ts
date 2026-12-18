import { deepStrictEqual, equal, ok } from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createReadStream, createWriteStream } from 'node:fs';
import {
  copyFile,
  mkdir,
  mkdtemp,
  rmdir,
  stat,
  unlink,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import sharp from 'sharp';
import { seedBookingDemo } from '../src/features/bookings/demo-seed';
import { publicImageReference } from '../src/features/catalog/queries';
import { seedFinanceDemo } from '../src/features/finance/demo-seed';
import {
  localImageStorage,
  normalizeSpaceImage,
} from '../src/features/spaces/storage';
import {
  occupancies,
  payments,
  reservations,
  spaceImages,
  spaces,
  users,
} from '../src/server/db/schema';
import { seedDevelopment } from '../src/server/db/seed';
import { openScratchDatabase } from '../tests/support/postgres';

async function transfer(
  action: 'pg_dump' | 'pg_restore',
  name: string,
  archive: string,
) {
  ok(/^espaco_livre_test_[a-f0-9]{32}$/.test(name));
  const dumping = action === 'pg_dump';
  const child = spawn(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'postgres',
      action,
      '--no-password',
      '--username',
      'espaco_livre',
      '--dbname',
      name,
      '--no-owner',
      '--no-acl',
      ...(dumping
        ? ['--format=custom']
        : ['--single-transaction', '--exit-on-error']),
    ],
    { windowsHide: true, stdio: ['pipe', 'pipe', 'inherit'] },
  );
  const completion = once(child, 'close');
  const stream = dumping
    ? pipeline(
        child.stdout,
        createWriteStream(archive, { flags: 'wx', mode: 0o600 }),
      )
    : pipeline(createReadStream(archive), child.stdin);
  const [[code]] = await Promise.all([completion, stream]);
  equal(code, 0, action + ' deve sair com código zero.');
}

type Scratch = Awaited<ReturnType<typeof openScratchDatabase>>;

async function counts({ db }: Scratch) {
  return {
    users: await db.$count(users),
    spaces: await db.$count(spaces),
    images: await db.$count(spaceImages),
    reservations: await db.$count(reservations),
    payments: await db.$count(payments),
    occupancies: await db.$count(occupancies),
  };
}

async function testRestore() {
  const root = await mkdtemp(join(tmpdir(), 'espaco-livre-restore-'));
  const sourceDir = join(root, 'source');
  const backupDir = join(root, 'backups');
  const targetDir = join(root, 'target');
  const archive = join(backupDir, 'database.dump');
  let source: Scratch | undefined;
  let target: Scratch | undefined;
  let fileName: string | undefined;
  try {
    await Promise.all(
      [sourceDir, backupDir, targetDir].map((dir) => mkdir(dir)),
    );
    source = await openScratchDatabase();
    target = await openScratchDatabase();
    await migrate(source.db, { migrationsFolder: './drizzle' });
    await seedDevelopment(source.db);
    await seedBookingDemo(source.db);
    await seedFinanceDemo(source.db);
    const slug = 'chacara-exemplo-serra';
    const [space] = await source.db
      .select({ id: spaces.id })
      .from(spaces)
      .where(eq(spaces.slug, slug));
    const png = await sharp({
      create: { width: 640, height: 480, channels: 3, background: '#145344' },
    })
      .png()
      .toBuffer();
    const image = await normalizeSpaceImage(
      new File([new Uint8Array(png)], 'fixture.png', { type: 'image/png' }),
    );
    const reference = await localImageStorage(sourceDir).put(image);
    fileName = reference.slice('local:'.length) + '.webp';
    const [{ id }] = await source.db
      .insert(spaceImages)
      .values({
        spaceId: space.id,
        url: reference,
        altText: 'Imagem sintética do ensaio',
        position: 999,
      })
      .returning({ id: spaceImages.id });
    const expected = await counts(source);
    ok(Object.values(expected).every((count) => count > 0));

    const started = performance.now();
    await transfer('pg_dump', source.url.pathname.slice(1), archive);
    await copyFile(join(sourceDir, fileName), join(backupDir, fileName));
    const backupMs = Math.round(performance.now() - started);
    const restoreStarted = performance.now();
    await transfer('pg_restore', target.url.pathname.slice(1), archive);
    await copyFile(join(backupDir, fileName), join(targetDir, fileName));
    const restoreMs = Math.round(performance.now() - restoreStarted);
    deepStrictEqual(await counts(target), expected);
    const restoredReference = await publicImageReference(target.db, slug, id);
    equal(restoredReference, reference);
    const recovered = await localImageStorage(targetDir).read(reference);
    ok(recovered);
    const digest = (bytes: Buffer) =>
      createHash('sha256').update(bytes).digest('hex');
    equal(digest(recovered), digest(image));
    console.log(
      JSON.stringify(
        {
          verified: expected,
          backupMs,
          restoreMs,
          archiveBytes: (await stat(archive)).size,
          imageSha256: digest(recovered),
        },
        null,
        2,
      ),
    );
  } finally {
    const cleanup = await Promise.allSettled([
      source?.close(),
      target?.close(),
    ]);
    await Promise.all([
      unlink(archive).catch(absent),
      ...[sourceDir, backupDir, targetDir].map(async (dir) => {
        if (fileName) await unlink(join(dir, fileName)).catch(absent);
      }),
    ]);
    await Promise.all(
      [sourceDir, backupDir, targetDir].map((dir) => rmdir(dir).catch(absent)),
    );
    await rmdir(root);
    if (cleanup.some((result) => result.status === 'rejected')) {
      console.error('Falha ao limpar um banco temporário do ensaio.');
      process.exitCode = 1;
    }
  }
}

function absent(error: NodeJS.ErrnoException) {
  if (error.code !== 'ENOENT') throw error;
}

testRestore().catch(() => {
  console.error(
    'O ensaio de restauração falhou. Verifique a instância local, o Docker e as permissões.',
  );
  process.exitCode = 1;
});
