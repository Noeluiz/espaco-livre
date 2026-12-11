import { and, asc, eq, isNull } from 'drizzle-orm';
import type { Database } from '../db/connection';
import { reservations, spaces, users } from '../db/schema';
import type { OwnerAuth } from './engine';
import { demoAccountBlocked } from './settings';

export async function readOwner(
  db: Database,
  auth: OwnerAuth,
  headers: Headers,
) {
  const session = await auth.api.getSession({ headers });
  if (!session) return null;

  const [owner] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(and(eq(users.id, session.user.id), isNull(users.archivedAt)))
    .limit(1);
  return owner && !demoAccountBlocked(owner.email) ? owner : null;
}

export type Owner = NonNullable<Awaited<ReturnType<typeof readOwner>>>;

export function listOwnerSpaces(db: Database, owner: Owner) {
  return db
    .select({ id: spaces.id, name: spaces.name, isActive: spaces.isActive })
    .from(spaces)
    .where(eq(spaces.ownerId, owner.id))
    .orderBy(asc(spaces.name))
    .limit(12);
}

export async function findOwnerSpace(db: Database, owner: Owner, id: string) {
  const [space] = await db
    .select({ id: spaces.id, name: spaces.name, isActive: spaces.isActive })
    .from(spaces)
    .where(and(eq(spaces.ownerId, owner.id), eq(spaces.id, id)))
    .limit(1);
  return space;
}

export async function findOwnerReservation(
  db: Database,
  owner: Owner,
  id: string,
) {
  const [reservation] = await db
    .select({
      id: reservations.id,
      spaceId: reservations.spaceId,
      status: reservations.status,
      startsAt: reservations.startsAt,
      endsAt: reservations.endsAt,
    })
    .from(reservations)
    .innerJoin(spaces, eq(spaces.id, reservations.spaceId))
    .where(and(eq(spaces.ownerId, owner.id), eq(reservations.id, id)))
    .limit(1);
  return reservation;
}
