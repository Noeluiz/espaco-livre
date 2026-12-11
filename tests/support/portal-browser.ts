import { expect, test as base } from '@playwright/test';
import { databaseUrl } from '../../src/server/db/config';
import { connectDatabase } from '../../src/server/db/connection';

export const test = base.extend<{ resetLoginAttempts: void }>({
  resetLoginAttempts: [
    async ({ baseURL }, use) => {
      const url = databaseUrl('DATABASE_URL', process.env.DATABASE_URL);
      if (
        baseURL !== 'http://127.0.0.1:3114' ||
        !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
        url.username !== 'espaco_livre' ||
        url.search ||
        !/^\/espaco_livre_test_[a-f0-9]{32}$/.test(url.pathname)
      )
        throw new Error(
          'O teste de navegador exige um banco temporário local do EspaçoLivre.',
        );
      const { pool } = connectDatabase(url);
      try {
        const { rows } = await pool.query('select current_database() as name');
        if (rows[0]?.name !== url.pathname.slice(1))
          throw new Error(
            'O banco conectado não corresponde ao banco temporário.',
          );
        await pool.query('delete from auth_login_attempts');
      } finally {
        await pool.end();
      }
      await use();
    },
    { auto: true },
  ],
});

export { expect };
