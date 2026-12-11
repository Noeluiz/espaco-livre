import { sql } from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import { localMidnight } from '../bookings/availability';
import { addDays, daysBetween, moveMonth } from '../bookings/dates';
import type { BookingStatus } from '../bookings/schema';
import { occupancyPercent, reportZone, type ReportPeriod } from './contracts';
import { safeInteger } from './ledger';
import {
  cashEvents,
  instantRange,
  netPerBooking,
  scopedSpaces,
} from './report-sql';

type Counters = Record<BookingStatus, string>;
type Totals = Counters & {
  period: 'current' | 'previous';
  received: string;
  expected: string;
  balance: string;
  active: string;
  booked_seconds: string;
  available_seconds: string;
};
type ChartRow = { bucket: string; received: string; expected: string };
type Upcoming = {
  id: string;
  customer: string;
  space: string;
  status: BookingStatus;
  starts_at: string;
};
type Activity = {
  id: string;
  event_id: string;
  customer: string;
  happened: string;
  kind: 'status' | 'receipt' | 'reversal';
  status: BookingStatus | null;
  cents: number | null;
};

function buckets(range: ReportPeriod, by: 'week' | 'month', rows: ChartRow[]) {
  const dayIndex = new Date(range.start + 'T00:00:00Z').getUTCDay();
  const first =
    by === 'week'
      ? addDays(range.start, -((dayIndex + 6) % 7))
      : range.start.slice(0, 7) + '-01';
  const byDay = new Map(rows.map((row) => [row.bucket, row]));
  const series: { day: string; received: number; expected: number }[] = [];
  for (
    let day = first;
    day <= range.end;
    day =
      by === 'week' ? addDays(day, 7) : moveMonth(day.slice(0, 7), 1) + '-01'
  ) {
    const row = byDay.get(day);
    series.push({
      day: day < range.start ? range.start : day,
      received: safeInteger(row?.received ?? 0),
      expected: safeInteger(row?.expected ?? 0),
    });
  }
  return series;
}

const summarize = (totals: Totals) => ({
  received: safeInteger(totals.received),
  expected: safeInteger(totals.expected),
  balance: safeInteger(totals.balance),
  active: safeInteger(totals.active),
  occupancy: occupancyPercent(
    Number(totals.booked_seconds),
    Number(totals.available_seconds),
  ),
  statuses: {
    pending: safeInteger(totals.pending),
    confirmed: safeInteger(totals.confirmed),
    completed: safeInteger(totals.completed),
    rejected: safeInteger(totals.rejected),
    cancelled: safeInteger(totals.cancelled),
  },
});

export async function dashboard(
  db: Database,
  owner: string,
  space: string | undefined,
  current: ReportPeriod,
  previous: ReportPeriod,
  now = new Date(),
) {
  const base = sql`
    WITH owned AS (${scopedSpaces(owner, space)}),
    scoped_reservations AS (
      SELECT r.id, r.starts_at, r.price_cents, r.status, r.customer_name AS customer, s.name AS space
      FROM reservations r JOIN owned s ON s.id = r.space_id
    ),
    cash AS (${cashEvents})`;
  const bucket =
    daysBetween(current.start, current.end) < 90 ? 'week' : 'month';
  return db.transaction(
    async (tx) => {
      const totals = await tx.execute<Totals>(sql`${base},
      windows(period, starts, ends) AS (
        VALUES ('current',${localMidnight(current.start, reportZone)},${localMidnight(addDays(current.end, 1), reportZone)}),
               ('previous',${localMidnight(previous.start, reportZone)},${localMidnight(addDays(previous.end, 1), reportZone)})
      )
      SELECT w.period, revenue.received, schedule.*,
        (SELECT count(*) FROM owned WHERE is_active) AS active,
        coverage.booked_seconds,
        extract(epoch from (w.ends-w.starts)) * (SELECT count(*) FROM owned WHERE is_active)
          - coverage.blocked_seconds AS available_seconds
      FROM windows w
      CROSS JOIN LATERAL (
        SELECT coalesce(sum(cents),0) AS received FROM cash WHERE occurred_at>=w.starts AND occurred_at<w.ends
      ) revenue
      CROSS JOIN LATERAL (
        SELECT count(*) FILTER (WHERE r.status='pending') AS pending, count(*) FILTER (WHERE r.status='confirmed') AS confirmed,
          count(*) FILTER (WHERE r.status='cancelled') AS cancelled, count(*) FILTER (WHERE r.status='rejected') AS rejected,
          count(*) FILTER (WHERE r.status='completed') AS completed,
          coalesce(sum(r.price_cents) FILTER (WHERE r.status IN ('confirmed','completed')),0) AS expected,
          coalesce(sum(greatest(0,r.price_cents-${netPerBooking})) FILTER (WHERE r.status IN ('confirmed','completed')),0) AS balance
        FROM scoped_reservations r WHERE r.starts_at>=w.starts AND r.starts_at<w.ends
      ) schedule
      CROSS JOIN LATERAL (
        SELECT coalesce(sum(extract(epoch from (least(o.ends_at,w.ends)-greatest(o.starts_at,w.starts))))
          FILTER (WHERE o.reservation_id IS NOT NULL),0) AS booked_seconds,
          coalesce(sum(extract(epoch from (least(o.ends_at,w.ends)-greatest(o.starts_at,w.starts))))
          FILTER (WHERE o.reservation_id IS NULL),0) AS blocked_seconds
        FROM occupancies o JOIN owned s ON s.id=o.space_id AND s.is_active
        WHERE o.released_at IS NULL AND o.starts_at<w.ends AND o.ends_at>w.starts
      ) coverage`);
      const evolution = await tx.execute<ChartRow>(sql`${base}
      SELECT to_char(date_trunc(${bucket},date_at AT TIME ZONE ${reportZone}),'YYYY-MM-DD') AS bucket,
        sum(received) AS received, sum(expected) AS expected
      FROM (
        SELECT occurred_at AS date_at, cents AS received, 0 AS expected
        FROM cash WHERE true ${instantRange(sql`occurred_at`, current.start, current.end)}
        UNION ALL
        SELECT starts_at, 0, price_cents FROM scoped_reservations
        WHERE status IN ('confirmed','completed') ${instantRange(sql`starts_at`, current.start, current.end)}
      ) totals GROUP BY 1 ORDER BY 1`);
      const upcoming = await tx.execute<Upcoming>(sql`${base}
      SELECT id, customer, space, status, starts_at FROM scoped_reservations
      WHERE status IN ('pending','confirmed') AND starts_at>=${now.toISOString()}::timestamptz
        ${instantRange(sql`starts_at`, current.start, current.end)}
      ORDER BY starts_at,id LIMIT 6`);
      const activities = await tx.execute<Activity>(sql`${base}
      SELECT * FROM (
        SELECT r.id, h.id::text AS event_id, r.customer, h.created_at AS happened,
          'status' AS kind, h.status, NULL::integer AS cents
        FROM reservation_status_history h JOIN scoped_reservations r ON r.id=h.reservation_id
        UNION ALL
        SELECT r.id, c.id::text, r.customer, c.audited_at, c.kind, NULL::reservation_status, c.cents
        FROM cash c JOIN scoped_reservations r ON r.id=c.reservation_id
      ) acts WHERE true ${instantRange(sql`happened`, current.start, current.end)}
      ORDER BY happened DESC, kind,event_id LIMIT 6`);
      return {
        current: summarize(
          totals.rows.find((row) => row.period === 'current')!,
        ),
        previous: summarize(
          totals.rows.find((row) => row.period === 'previous')!,
        ),
        series: buckets(current, bucket, evolution.rows),
        upcoming: upcoming.rows,
        activities: activities.rows,
      };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}

export type Dashboard = Awaited<ReturnType<typeof dashboard>>;
