import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

export function connectDatabase(url: URL) {
  const pool = new Pool({
    connectionString: url.href,
    connectionTimeoutMillis: 5_000,
  });

  return { db: drizzle(pool, { schema }), pool };
}

export type Database = ReturnType<typeof connectDatabase>['db'];
