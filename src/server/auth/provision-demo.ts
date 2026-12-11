import { and, inArray, isNull } from 'drizzle-orm';
import { provisioningPassword } from '../../lib/owner-credentials';
import type { Database } from '../db/connection';
import { authAccounts, users } from '../db/schema';
import { hashOwnerPassword } from './password';

export const demoOwners = ['serra@example.test', 'vale@example.test'];

export async function provisionDemoOwners(db: Database, password: unknown) {
  const valid = provisioningPassword.safeParse(password);
  if (!valid.success)
    throw new Error('Defina AUTH_DEMO_PASSWORD com 12 a 128 caracteres.');

  const owners = await db
    .select({ id: users.id })
    .from(users)
    .where(and(inArray(users.email, demoOwners), isNull(users.archivedAt)));
  if (owners.length !== demoOwners.length)
    throw new Error(
      'Execute o seed dos proprietários fictícios antes de criar credenciais.',
    );

  const accounts = await Promise.all(
    owners.map(async ({ id }) => ({
      userId: id,
      accountId: id,
      providerId: 'credential',
      password: await hashOwnerPassword(valid.data),
    })),
  );
  await db
    .insert(authAccounts)
    .values(accounts)
    .onConflictDoNothing({
      target: [authAccounts.providerId, authAccounts.accountId],
    });
}
