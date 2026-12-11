import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { seedPublicCatalog } from '../src/features/catalog/demo-seed';
import { seedBookingDemo } from '../src/features/bookings/demo-seed';
import { seedFinanceDemo } from '../src/features/finance/demo-seed';
import { localDatabaseUrl } from '../src/server/db/config';
import { connectDatabase } from '../src/server/db/connection';
import { seedDevelopment, seedManagedSpaces } from '../src/server/db/seed';

async function main() {
  const action = process.argv[2];
  if (action !== 'migrate' && action !== 'seed') {
    throw new Error('Use db:migrate ou db:seed.');
  }
  if (process.env.NODE_ENV === 'production')
    throw new Error('Use o procedimento de migrations de produção.');

  const { db, pool } = connectDatabase(
    localDatabaseUrl('DATABASE_URL', process.env.DATABASE_URL),
  );
  try {
    if (action === 'migrate') {
      await migrate(db, { migrationsFolder: './drizzle' });
      console.log('Migrations verificadas no banco local espaco_livre.');
    } else {
      await seedDevelopment(db);
      await seedManagedSpaces(db);
      await seedPublicCatalog(db);
      await seedBookingDemo(db);
      await seedFinanceDemo(db);
      console.log('Seed fictício verificado no banco local espaco_livre.');
    }
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  const code =
    typeof cause === 'object' && cause !== null && 'code' in cause
      ? String(cause.code)
      : undefined;

  // Erros do driver podem incluir a query ou detalhes da conexão.
  const message =
    error instanceof Error &&
    (error.message.startsWith('Defina ') ||
      error.message.startsWith('DATABASE_URL ') ||
      error.message.startsWith('Use o procedimento'))
      ? error.message
      : 'Falha na operação de banco local' +
        (code && /^[A-Z0-9_]+$/u.test(code) ? ' (' + code + ')' : '') +
        '.';
  console.error(message);
  process.exitCode = 1;
});
