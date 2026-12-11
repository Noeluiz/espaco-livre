import { randomUUID } from 'node:crypto';
import { localDatabaseUrl } from '../../src/server/db/config';
import { connectDatabase } from '../../src/server/db/connection';

export async function openScratchDatabase() {
  const adminUrl = localDatabaseUrl(
    'TEST_DATABASE_URL',
    process.env.TEST_DATABASE_URL,
  );
  const admin = connectDatabase(adminUrl).pool;
  const name = 'espaco_livre_test_' + randomUUID().replaceAll('-', '');
  // A única interpolação de identificador é um nome temporário gerado neste processo.
  const identifier = '"' + name + '"';
  try {
    const result = await admin.query(
      'SELECT current_database() AS db, current_user AS role',
    );
    if (
      result.rows[0]?.db !== 'postgres' ||
      result.rows[0]?.role !== 'espaco_livre'
    ) {
      throw new Error(
        'Conexão de manutenção diferente da instância local do projeto.',
      );
    }
    await admin.query('CREATE DATABASE ' + identifier + ' TEMPLATE template0');
  } catch (error) {
    await admin.end();
    throw error;
  }

  const url = new URL(adminUrl);
  url.pathname = '/' + name;
  const connection = connectDatabase(url);
  return {
    ...connection,
    url,
    async close() {
      try {
        await connection.pool.end();
        await admin.query('DROP DATABASE ' + identifier);
      } finally {
        await admin.end();
      }
    },
  };
}
