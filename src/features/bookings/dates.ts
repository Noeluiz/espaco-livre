const dayMs = 86_400_000;
export const bookingHorizon = 365;
export const maximumDays = 30;
export type DateRange = { start: string; end: string };

export function addDays(day: string, amount: number) {
  return new Date(Date.parse(day + 'T00:00:00Z') + amount * dayMs)
    .toISOString()
    .slice(0, 10);
}

export function daysBetween(start: string, end: string) {
  return (
    (Date.parse(end + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / dayMs
  );
}

export function validCalendarDay(value: string) {
  if (
    !/^\d{4}-\d{2}-\d{2}$/u.test(value) ||
    value < '1900-01-01' ||
    value > '9998-12-31'
  )
    return false;
  const time = Date.parse(value + 'T00:00:00Z');
  return (
    Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  );
}

export function localToday(timeZone: string, now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function moveMonth(month: string, step: number) {
  const date = new Date(month + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + step);
  return date.toISOString().slice(0, 7);
}

export function monthDays(month: string) {
  const start = month + '-01';
  const end = moveMonth(month, 1) + '-01';
  return {
    offset: (new Date(start + 'T00:00:00Z').getUTCDay() + 6) % 7,
    days: Array.from({ length: daysBetween(start, end) }, (_, index) =>
      addDays(start, index),
    ),
  };
}

const dateLabel = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'UTC',
  dateStyle: 'medium',
});
export const displayDay = (day: string) =>
  dateLabel.format(new Date(day + 'T00:00:00Z'));
export const longDay = (day: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    dateStyle: 'full',
  }).format(new Date(day + 'T00:00:00Z'));
export const displayMonth = (month: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(month + '-01T00:00:00Z'));
