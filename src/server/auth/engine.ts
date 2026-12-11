import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { and, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/connection';
import {
  authAccounts,
  authSessions,
  authVerifications,
  users,
} from '../db/schema';
import { demoAccountBlocked, type AuthSettings } from './settings';
import { hashOwnerPassword, verifyOwnerPassword } from './password';

export const sessionLifetime = 8 * 60 * 60;

export function createOwnerAuth(db: Database, settings: AuthSettings) {
  return betterAuth({
    appName: 'EspaçoLivre',
    baseURL: settings.origin,
    secret: settings.secret,
    trustedOrigins: [settings.origin],
    database: drizzleAdapter(db, {
      provider: 'pg',
      schema: {
        user: users,
        account: authAccounts,
        session: authSessions,
        verification: authVerifications,
      },
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      password: { hash: hashOwnerPassword, verify: verifyOwnerPassword },
    },
    session: {
      expiresIn: sessionLifetime,
      disableSessionRefresh: true,
      cookieCache: { enabled: false },
    },
    advanced: {
      useSecureCookies: settings.secureCookies,
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
      database: { generateId: 'uuid' },
      ipAddress: { disableIpTracking: true },
    },
    rateLimit: { enabled: false },
    logger: { disabled: true },
    databaseHooks: {
      session: {
        create: {
          before: async ({ userId }) => {
            const [active] = await db
              .select({ email: users.email })
              .from(users)
              .where(and(eq(users.id, userId), isNull(users.archivedAt)))
              .limit(1);
            if (!active || demoAccountBlocked(active.email)) return false;
          },
        },
      },
    },
  });
}

export type OwnerAuth = ReturnType<typeof createOwnerAuth>;
