import { sql, type SQL } from 'drizzle-orm';
import { addDays } from '../bookings/dates';
import { localMidnight } from '../bookings/availability';
import { reportZone } from './contracts';

export const scopedSpaces = (owner: string, space?: string) => sql`
  SELECT id, name, is_active FROM spaces WHERE owner_id = ${owner}::uuid
    ${space ? sql`AND id = ${space}::uuid` : sql.empty()}
`;

export function instantRange(column: SQL, start?: string, end?: string) {
  return sql`
    ${start ? sql`AND ${column} >= ${localMidnight(start, reportZone)}` : sql.empty()}
    ${end ? sql`AND ${column} < ${localMidnight(addDays(end, 1), reportZone)}` : sql.empty()}
  `;
}

export const netPerBooking = sql`coalesce((
  SELECT sum(p.amount_cents) FROM payments p
  WHERE p.reservation_id = r.id AND p.reversed_at IS NULL
),0)`;

export const cashEvents = sql`
  SELECT p.id, p.reservation_id, p.paid_at AS occurred_at, p.created_at AS audited_at, p.amount_cents AS cents,
    p.reference, p.method, 'receipt' AS kind
  FROM payments p JOIN scoped_reservations r ON r.id = p.reservation_id
  UNION ALL
  SELECT p.id, p.reservation_id, p.reversed_at, p.reversed_at, -p.amount_cents, p.reference, p.method, 'reversal'
  FROM payments p JOIN scoped_reservations r ON r.id = p.reservation_id
  WHERE p.reversed_at IS NOT NULL
`;
