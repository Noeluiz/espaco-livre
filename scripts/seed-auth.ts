import { provisionDemoOwners } from '../src/server/auth/provision-demo';
import { localDatabaseUrl } from '../src/server/db/config';
import { connectDatabase } from '../src/server/db/connection';

async function main() {
  if (process.env.NODE_ENV === 'production')
    throw new Error(
      'Seed de credenciais disponível apenas em desenvolvimento.',
    );

  const { db, pool } = connectDatabase(
    localDatabaseUrl('DATABASE_URL', process.env.DATABASE_URL),
  );
  try {
    await provisionDemoOwners(db, process.env.AUTH_DEMO_PASSWORD);
    console.log(
      'Credenciais dos proprietários fictícios verificadas. Contas existentes foram preservadas.',
    );
  } finally {
    await pool.end();
  }
}

main().catch(() => {
  console.error(
    'Não foi possível preparar as contas fictícias. Confira o banco local, as migrations, o seed de dados e AUTH_DEMO_PASSWORD.',
  );
  process.exitCode = 1;
});
