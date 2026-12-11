import { sql } from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import type { BookingStatus } from '../bookings/schema';
import {
  referenceSuffix,
  reservationIdFromReference,
} from '../bookings/reference';
import { displayDay, localToday } from '../bookings/dates';
import {
  exportLimit,
  financialStatuses,
  formatInstant,
  methods,
  pageSize,
  reportZone,
  type ListFilters,
  type FinancialStatus,
} from './contracts';
import { financeCsv } from './csv';
import { FinanceIssue, safeInteger } from './ledger';
import {
  cashEvents,
  instantRange,
  netPerBooking,
  scopedSpaces,
} from './report-sql';

type ReportRow = {
  id: string;
  movement_id: string | null;
  kind: 'receipt' | 'reversal' | null;
  space: string;
  customer: string;
  agreed: number;
  net: string;
  situation: FinancialStatus;
  status: BookingStatus;
  occurred_at: string;
  cents: number | null;
  method: keyof typeof methods | null;
  reference: string | null;
};

function reportQuery(owner: string, filters: ListFilters) {
  const search = filters.q.toLowerCase();
  const reference = referenceSuffix(filters.q);
  const referenceId = reservationIdFromReference(filters.q);
  const base = sql`
    WITH scoped_spaces AS (${scopedSpaces(owner, filters.space)}),
    scoped_reservations AS (
      SELECT r.id, r.starts_at, r.price_cents AS agreed, r.status,
             r.customer_name AS customer, s.name AS space, ${netPerBooking} AS net
      FROM reservations r JOIN scoped_spaces s ON s.id = r.space_id
      WHERE true ${
        filters.q
          ? sql`AND (
        strpos(lower(r.customer_name), ${search}) > 0 OR strpos(r.id::text,${search}) > 0
        ${referenceId ? sql`OR r.id = ${referenceId}::uuid` : sql.empty()}
        ${reference ? sql`OR right(r.id::text, 12) = ${reference}` : sql.empty()}
      )`
          : sql.empty()
      }
      ${filters.view === 'balances' ? instantRange(sql`r.starts_at`, filters.start, filters.end) : sql.empty()}
    ),
    balances AS (
      SELECT *, CASE WHEN net >= agreed THEN 'paid' WHEN net > 0 THEN 'partial' ELSE 'open' END AS situation
      FROM scoped_reservations
    ),
    cash AS (${cashEvents}),
    results AS (
      ${
        filters.view === 'balances'
          ? sql`
        SELECT b.id, NULL::uuid AS movement_id, NULL::text AS kind, b.space, b.customer,
               b.agreed, b.net, b.situation, b.status, b.starts_at AS occurred_at,
               NULL::integer AS cents, NULL::payment_method AS method, NULL::text AS reference
        FROM balances b WHERE true
      `
          : sql`
        SELECT b.id, c.id AS movement_id, c.kind, b.space, b.customer,
               b.agreed, b.net, b.situation, b.status, c.occurred_at, c.cents, c.method, c.reference
        FROM balances b JOIN cash c ON c.reservation_id = b.id
        WHERE true ${instantRange(sql`c.occurred_at`, filters.start, filters.end)}
      `
      }
      ${filters.situation ? sql`AND b.situation = ${filters.situation}` : sql.empty()}
    )`;
  return base;
}

const snapshot = {
  isolationLevel: 'repeatable read',
  accessMode: 'read only',
} as const;
const sorted = sql`ORDER BY occurred_at DESC, id ASC, movement_id ASC, kind ASC`;

function serialize(row: ReportRow) {
  const received = safeInteger(row.net);
  return {
    id: row.id,
    movementId: row.movement_id,
    kind: row.kind,
    space: row.space,
    customer: row.customer,
    agreed: row.agreed,
    received,
    balance: Math.max(0, row.agreed - received),
    situation: row.situation,
    status: row.status,
    date: new Date(row.occurred_at).toISOString(),
    cents: row.cents,
    method: row.method,
    reference: row.reference,
  };
}

export async function financeList(
  db: Database,
  owner: string,
  filters: ListFilters,
) {
  const query = reportQuery(owner, filters);
  return db.transaction(async (tx) => {
    const count = await tx.execute<{ total: string }>(
      sql`${query} SELECT count(*) AS total FROM results`,
    );
    const total = safeInteger(count.rows[0].total);
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(filters.page, totalPages);
    const data = await tx.execute<ReportRow>(sql`${query}
      SELECT * FROM results ${sorted} LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`);
    return { total, totalPages, page, rows: data.rows.map(serialize) };
  }, snapshot);
}
export type FinanceList = Awaited<ReturnType<typeof financeList>>;

export async function exportFinance(
  db: Database,
  owner: string,
  filters: ListFilters,
) {
  const data = await db.execute<ReportRow>(sql`${reportQuery(owner, filters)}
    SELECT * FROM results ${sorted} LIMIT ${exportLimit + 1}`);
  if (data.rows.length > exportLimit)
    throw new FinanceIssue(
      422,
      'O resultado tem mais de 10.000 linhas. Refine os filtros para exportar.',
    );
  const rows = data.rows.map(serialize);
  if (filters.view === 'movements')
    return financeCsv([
      [
        'Data',
        'Tipo',
        'Reserva',
        'Cliente',
        'Espaço',
        'Valor (centavos)',
        'Método',
        'Referência',
        'Situação',
      ],
      ...rows.map((row) => [
        formatInstant(row.date),
        row.kind === 'reversal' ? 'Estorno' : 'Recebimento',
        row.id,
        row.customer,
        row.space,
        row.cents ?? 0,
        row.method ? methods[row.method] : '',
        row.reference ?? '',
        financialStatuses[row.situation],
      ]),
    ]);
  return financeCsv([
    [
      'Reserva',
      'Cliente',
      'Espaço',
      'Data do evento',
      'Acordado (centavos)',
      'Recebido (centavos)',
      'Saldo (centavos)',
      'Situação',
    ],
    ...rows.map((row) => [
      row.id,
      row.customer,
      row.space,
      displayDay(localToday(reportZone, new Date(row.date))),
      row.agreed,
      row.received,
      row.balance,
      financialStatuses[row.situation],
    ]),
  ]);
}
