import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { provisionDemoOwners } from '../src/server/auth/provision-demo';
import { seedDevelopment } from '../src/server/db/seed';
import { openScratchDatabase } from '../tests/support/postgres';

async function main() {
  const scratch = await openScratchDatabase();
  try {
    const password = randomBytes(24).toString('base64url');
    await migrate(scratch.db, { migrationsFolder: './drizzle' });
    await seedDevelopment(scratch.db);
    await provisionDemoOwners(scratch.db, password);

    const child = spawn(
      process.execPath,
      [
        'scripts/playwright.mjs',
        'test',
        '--config',
        'playwright.auth.config.ts',
        ...process.argv.slice(2),
      ],
      {
        stdio: 'inherit',
        env: {
          ...process.env,
          AUTH_BASE_URL: 'http://127.0.0.1:3114',
          AUTH_SECRET: randomBytes(32).toString('base64url'),
          DATABASE_URL: scratch.url.href,
          TEST_OWNER_PASSWORD: password,
          NEXT_TELEMETRY_DISABLED: '1',
        },
      },
    );
    const [code] = await once(child, 'exit');
    process.exitCode = typeof code === 'number' ? code : 1;
  } finally {
    await scratch.close();
  }
}

main().catch(() => {
  console.error(
    'Não foi possível preparar ou encerrar o ambiente isolado de navegação da autenticação.',
  );
  process.exitCode = 1;
});
