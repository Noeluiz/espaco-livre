import { createHmac } from 'node:crypto';
import { lt, sql } from 'drizzle-orm';
import type { Database } from '../db/connection';
import { authLoginAttempts } from '../db/schema';

const globalKey = 'global';
export async function consumeRequestBucket(
  db: Database,
  key: string,
  limit: number,
  seconds = 60,
) {
  const deadline = sql<Date>`now() + make_interval(secs => ${seconds})`;
  const [bucket] = await db
    .insert(authLoginAttempts)
    .values({ key, count: 1, expiresAt: deadline })
    .onConflictDoUpdate({
      target: authLoginAttempts.key,
      set: {
        count: sql`case when ${authLoginAttempts.expiresAt} <= now() then 1 else least(${authLoginAttempts.count} + 1, ${limit + 1}) end`,
        expiresAt: sql`case when ${authLoginAttempts.expiresAt} <= now() then ${deadline} else ${authLoginAttempts.expiresAt} end`,
      },
    })
    .returning({
      count: authLoginAttempts.count,
      expiresAt: authLoginAttempts.expiresAt,
    });
  return bucket;
}

export async function loginRetryAfter(
  db: Database,
  secret: string,
  email: string,
) {
  const global = await consumeRequestBucket(db, globalKey, 60);
  if (global.count === 1)
    await db
      .delete(authLoginAttempts)
      .where(lt(authLoginAttempts.expiresAt, sql`now()`));
  if (global.count > 60)
    return Math.max(
      1,
      Math.ceil((global.expiresAt.getTime() - Date.now()) / 1000),
    );

  const key = createHmac('sha256', secret)
    .update('login:' + email)
    .digest('hex');
  const account = await consumeRequestBucket(db, key, 5);
  if (account.count <= 5) return null;

  return Math.max(
    1,
    Math.ceil((account.expiresAt.getTime() - Date.now()) / 1000),
  );
}

const ownerLimits = { export: 12, spaceWrite: 20 };

export async function ownerRequestRetryAfter(
  db: Database,
  operation: keyof typeof ownerLimits,
  ownerId: string,
) {
  const limit = ownerLimits[operation];
  const bucket = await consumeRequestBucket(
    db,
    `owner:${operation}:${ownerId}`,
    limit,
  );
  return bucket.count <= limit
    ? null
    : Math.max(1, Math.ceil((bucket.expiresAt.getTime() - Date.now()) / 1000));
}
