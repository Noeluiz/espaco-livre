import { and, asc, eq, sql } from 'drizzle-orm';
import { databaseCode, localMidnight } from '../bookings/availability';
import { localToday } from '../bookings/dates';
import type { Database } from '../../server/db/connection';
import { payments, reservations, spaces, users } from '../../server/db/schema';
import { reportZone, statusFor, type PaymentInput } from './contracts';

export class FinanceIssue extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function safeInteger(value: string | number) {
  const result = Number(value);
  if (!Number.isSafeInteger(result))
    throw new Error('Total fora da faixa de precisão.');
  return result;
}

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
const snapshot = {
  isolationLevel: 'repeatable read',
  accessMode: 'read only',
} as const;
const localDayOfPayment = sql<string>`to_char(${payments.paidAt} at time zone ${reportZone}, 'YYYY-MM-DD')`;
const receiptFields = {
  id: payments.id,
  amountCents: payments.amountCents,
  method: payments.method,
  day: localDayOfPayment,
  reference: payments.reference,
  notes: payments.notes,
  reservationId: payments.reservationId,
};

async function lockReservation(
  tx: Transaction,
  ownerId: string,
  reservationId: string,
) {
  const [reservation] = await tx
    .select({ priceCents: reservations.priceCents })
    .from(reservations)
    .innerJoin(spaces, eq(reservations.spaceId, spaces.id))
    .where(and(eq(reservations.id, reservationId), eq(spaces.ownerId, ownerId)))
    .for('no key update', { of: reservations });
  if (!reservation) throw new FinanceIssue(404, 'Reserva não encontrada.');
  return reservation;
}

export async function recordPayment(
  db: Database,
  ownerId: string,
  reservationId: string,
  id: string,
  input: PaymentInput,
  now = new Date(),
) {
  if (
    !Number.isInteger(input.amountCents) ||
    input.amountCents <= 0 ||
    input.amountCents > 2_147_483_647
  )
    throw new FinanceIssue(400, 'Informe um valor positivo em centavos.');
  try {
    return await db.transaction(async (tx) => {
      const reservation = await lockReservation(tx, ownerId, reservationId);
      const [existing] = await tx
        .select(receiptFields)
        .from(payments)
        .where(eq(payments.id, id));
      if (existing) {
        if (
          existing.reservationId === reservationId &&
          existing.amountCents === input.amountCents &&
          existing.method === input.method &&
          existing.day === input.day &&
          (existing.reference ?? '') === input.reference &&
          (existing.notes ?? '') === input.notes
        )
          return { id, repeated: true };
        throw new FinanceIssue(
          409,
          'Este identificador já foi usado em outro lançamento.',
        );
      }
      if (input.day > localToday(reportZone, now))
        throw new FinanceIssue(
          400,
          'Informe uma data de recebimento até hoje.',
        );
      const [balance] = await tx
        .select({
          received: sql<string>`coalesce(sum(${payments.amountCents}) filter (where ${payments.reversedAt} is null),0)::text`,
        })
        .from(payments)
        .where(eq(payments.reservationId, reservationId));
      if (
        input.amountCents >
        reservation.priceCents - safeInteger(balance.received)
      )
        throw new FinanceIssue(
          409,
          'O valor excede o saldo restante da reserva.',
        );
      const [saved] = await tx
        .insert(payments)
        .values({
          id,
          reservationId,
          recordedBy: ownerId,
          amountCents: input.amountCents,
          method: input.method,
          paidAt: localMidnight(input.day, reportZone),
          reference: input.reference || null,
          notes: input.notes || null,
        })
        .onConflictDoNothing({ target: payments.id })
        .returning({ id: payments.id });
      if (!saved)
        throw new FinanceIssue(
          409,
          'Este identificador já foi usado em outro lançamento.',
        );
      return { id: saved.id, repeated: false };
    });
  } catch (error) {
    if (databaseCode(error) === '23514')
      throw new FinanceIssue(
        409,
        'O valor excede o saldo restante da reserva.',
      );
    throw error;
  }
}

export async function reversePayment(
  db: Database,
  ownerId: string,
  reservationId: string,
  paymentId: string,
  key: string,
  reason: string,
) {
  try {
    return await db.transaction(async (tx) => {
      await lockReservation(tx, ownerId, reservationId);
      const [payment] = await tx
        .select({
          reversedAt: payments.reversedAt,
          reversalReason: payments.reversalReason,
          reversalKey: payments.reversalKey,
        })
        .from(payments)
        .where(
          and(
            eq(payments.id, paymentId),
            eq(payments.reservationId, reservationId),
          ),
        );
      if (!payment) throw new FinanceIssue(404, 'Pagamento não encontrado.');
      if (payment.reversedAt) {
        if (payment.reversalKey === key && payment.reversalReason === reason)
          return { id: paymentId, repeated: true };
        throw new FinanceIssue(409, 'Este pagamento já foi estornado.');
      }
      await tx
        .update(payments)
        .set({
          reversedAt: sql`now()`,
          reversedBy: ownerId,
          reversalKey: key,
          reversalReason: reason,
        })
        .where(eq(payments.id, paymentId));
      return { id: paymentId, repeated: false };
    });
  } catch (error) {
    if (databaseCode(error) === '23505')
      throw new FinanceIssue(
        409,
        'Este identificador já foi usado em outro estorno.',
      );
    throw error;
  }
}

export async function financialReservation(
  db: Database,
  ownerId: string,
  reservationId: string,
) {
  return db.transaction(async (tx) => {
    const [reservation] = await tx
      .select({
        id: reservations.id,
        agreed: reservations.priceCents,
        name: reservations.customerName,
        space: spaces.name,
        startsAt: reservations.startsAt,
        status: reservations.status,
      })
      .from(reservations)
      .innerJoin(spaces, eq(reservations.spaceId, spaces.id))
      .where(
        and(eq(reservations.id, reservationId), eq(spaces.ownerId, ownerId)),
      );
    if (!reservation) return null;
    const entries = await tx
      .select({
        ...receiptFields,
        reversedAt: payments.reversedAt,
        reason: payments.reversalReason,
        createdAt: payments.createdAt,
        recordedBy: sql<
          string | null
        >`(select ${users.name} from ${users} where ${users.id} = ${payments.recordedBy})`,
        reversedBy: sql<
          string | null
        >`(select ${users.name} from ${users} where ${users.id} = ${payments.reversedBy})`,
      })
      .from(payments)
      .where(eq(payments.reservationId, reservationId))
      .orderBy(asc(payments.paidAt), asc(payments.createdAt), asc(payments.id));
    const received = entries.reduce(
      (total, item) => total + (item.reversedAt ? 0 : item.amountCents),
      0,
    );
    return {
      ...reservation,
      entries,
      received,
      balance: Math.max(0, reservation.agreed - received),
      situation: statusFor(reservation.agreed, received),
    };
  }, snapshot);
}

export type FinancialReservation = NonNullable<
  Awaited<ReturnType<typeof financialReservation>>
>;
