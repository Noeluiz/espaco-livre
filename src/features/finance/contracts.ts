import '../../lib/zod';
import { z } from 'zod';
import {
  addDays,
  daysBetween,
  localToday,
  moveMonth,
  validCalendarDay,
} from '../bookings/dates';
import { localDay } from '../bookings/schema';

export const reportZone = 'America/Sao_Paulo';
export const methods = {
  pix: 'Pix',
  cash: 'Dinheiro',
  card: 'Cartão',
  bank_transfer: 'Transferência',
  other: 'Outro',
} as const;
export const financialStatuses = {
  open: 'Em aberto',
  partial: 'Parcial',
  paid: 'Quitada',
} as const;
export type FinancialStatus = keyof typeof financialStatuses;
export const periods = {
  month: 'Mês atual',
  last30: 'Últimos 30 dias',
  last90: 'Últimos 90 dias',
  year: 'Ano atual',
  custom: 'Personalizado',
} as const;
export type PeriodChoice = keyof typeof periods;
export type ReportPeriod = { start: string; end: string };
export const pageSize = 12;
export const exportLimit = 10_000;
export const financeId = z.uuid();

export const paymentInput = z.strictObject({
  amountCents: z
    .number()
    .int()
    .min(1, 'Informe um valor positivo.')
    .max(2_147_483_647),
  method: z.enum(Object.keys(methods) as (keyof typeof methods)[]),
  day: localDay,
  reference: z.string().trim().max(100).default(''),
  notes: z.string().trim().max(500).default(''),
});
export const reversalInput = z.strictObject({
  reason: z.string().trim().min(3, 'Informe o motivo do estorno.').max(500),
});
export const listInput = z
  .strictObject({
    view: z.enum(['balances', 'movements']).default('balances'),
    q: z.string().trim().max(100).default(''),
    space: financeId.optional(),
    start: localDay.optional(),
    end: localDay.optional(),
    situation: z
      .enum(Object.keys(financialStatuses) as FinancialStatus[])
      .optional(),
    page: z.number().int().positive().max(100_000).default(1),
  })
  .refine(
    ({ start, end }) => !start || !end || start <= end,
    'Informe um intervalo de datas válido.',
  );
export type PaymentInput = z.output<typeof paymentInput>;
export type ListFilters = z.output<typeof listInput>;

export function periodFromQuery(
  query: { period?: unknown; start?: unknown; end?: unknown },
  now = new Date(),
) {
  const today = localToday(reportZone, now);
  const period = z
    .enum(Object.keys(periods) as PeriodChoice[])
    .catch('month')
    .parse(query.period);
  let range: ReportPeriod;
  let error = '';
  if (period === 'year') {
    const year = today.slice(0, 4);
    range = { start: year + '-01-01', end: year + '-12-31' };
  } else if (period === 'last30' || period === 'last90') {
    range = {
      start: addDays(today, period === 'last30' ? -29 : -89),
      end: today,
    };
  } else if (
    period === 'custom' &&
    typeof query.start === 'string' &&
    typeof query.end === 'string' &&
    validCalendarDay(query.start) &&
    validCalendarDay(query.end) &&
    query.start <= query.end &&
    daysBetween(query.start, query.end) < 366
  ) {
    range = { start: query.start, end: query.end };
  } else {
    if (period === 'custom')
      error = 'Informe um intervalo válido de até 366 dias.';
    range = {
      start: today.slice(0, 7) + '-01',
      end: addDays(moveMonth(today.slice(0, 7), 1) + '-01', -1),
    };
  }
  const length = daysBetween(range.start, range.end) + 1;
  return {
    choice: error ? ('month' as const) : period,
    current: range,
    previous: {
      start: addDays(range.start, -length),
      end: addDays(range.start, -1),
    },
    error,
  };
}

export function occupancyPercent(
  reservedSeconds: number,
  availableSeconds: number,
) {
  return availableSeconds > 0
    ? (reservedSeconds / availableSeconds) * 100
    : null;
}

const instantFormat = new Intl.DateTimeFormat('pt-BR', {
  timeZone: reportZone,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
export const formatInstant = (value: string | Date) =>
  instantFormat.format(new Date(value));

export const statusFor = (agreed: number, received: number): FinancialStatus =>
  received >= agreed ? 'paid' : received > 0 ? 'partial' : 'open';
