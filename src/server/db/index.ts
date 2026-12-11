import 'server-only';

import { databaseUrl } from './config';
import { connectDatabase, type Database } from './connection';

let database: Database | undefined;

export function getDatabase() {
  database ??= connectDatabase(
    databaseUrl('DATABASE_URL', process.env.DATABASE_URL),
  ).db;
  return database;
}
