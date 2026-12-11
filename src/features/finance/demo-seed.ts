import { eq } from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import { reservations, spaces } from '../../server/db/schema';
import { addDays, localToday } from '../bookings/dates';
import { reportZone } from './contracts';
import { FinanceIssue, recordPayment } from './ledger';

const receipts = [
  { id: '011', reservation: '012', offset: -1, amount: 24_000, method: 'pix' },
  { id: '012', reservation: '012', offset: -7, amount: 16_000, method: 'cash' },
  {
    id: '013',
    reservation: '013',
    offset: -14,
    amount: 62_000,
    method: 'bank_transfer',
  },
  {
    id: '014',
    reservation: '014',
    offset: -25,
    amount: 12_000,
    method: 'card',
  },
  { id: '015', reservation: '011', offset: -20, amount: 18_000, method: 'pix' },
] as const;

export async function seedFinanceDemo(db: Database, now = new Date()) {
  const today = localToday(reportZone, now);
  for (const receipt of receipts) {
    const reservationId =
      '40000000-0000-4000-8000-000000000' + receipt.reservation;
    const [booking] = await db
      .select({ ownerId: spaces.ownerId })
      .from(reservations)
      .innerJoin(spaces, eq(spaces.id, reservations.spaceId))
      .where(eq(reservations.id, reservationId));
    if (!booking) continue;
    try {
      await recordPayment(
        db,
        booking.ownerId,
        reservationId,
        '70000000-0000-4000-8000-000000000' + receipt.id,
        {
          amountCents: receipt.amount,
          method: receipt.method,
          day: addDays(today, receipt.offset),
          reference: 'DEMONSTRAÇÃO-' + receipt.id,
          notes: 'Recebimento fictício para demonstração.',
        },
        now,
      );
    } catch (error) {
      if (!(error instanceof FinanceIssue) || error.status !== 409) throw error;
    }
  }
}
