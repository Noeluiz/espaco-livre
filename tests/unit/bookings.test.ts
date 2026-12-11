import { expect, test } from 'vitest';
import {
  addDays,
  daysBetween,
  localToday,
  monthDays,
  moveMonth,
  validCalendarDay,
} from '../../src/features/bookings/dates';
import {
  bookingInput,
  blockInput,
  statusInput,
  transitions,
} from '../../src/features/bookings/schema';

const request = {
  start: '2028-02-29',
  end: '2028-03-01',
  fullName: 'Visitante Exemplo',
  email: ' EXEMPLO@example.test ',
  phone: '(11) 00000-0000',
  guests: 28,
  eventType: 'Celebração',
  notes: '',
};
test('calcula diárias civis entre meses e respeita datas bissextas', () => {
  expect(validCalendarDay('2028-02-29')).toBe(true);
  expect(validCalendarDay('2027-02-29')).toBe(false);
  expect(addDays('2028-02-29', 1)).toBe('2028-03-01');
  expect(daysBetween('2028-02-28', '2028-03-01')).toBe(2);
  expect(monthDays('2028-02').days).toHaveLength(29);
  expect(moveMonth('2027-12', 1)).toBe('2028-01');
});
test('usa o dia local do espaço ao cruzar meia-noite UTC', () => {
  const instant = new Date('2027-01-01T01:30:00Z');
  expect(localToday('America/Sao_Paulo', instant)).toBe('2026-12-31');
  expect(localToday('Asia/Tokyo', instant)).toBe('2027-01-01');
});
test('valida solicitação sem aceitar preço, convidados inválidos ou campos de automação', () => {
  expect(bookingInput.parse(request).email).toBe('exemplo@example.test');
  for (const patch of [
    { priceCents: 5 },
    { guests: 0 },
    { guests: 1.25 },
    { email: 'x' },
    { phone: 'abc' },
    { end: '2028-02-01' },
    { end: '2028-04-01' },
    { website: 'bot' },
  ])
    expect(bookingInput.safeParse({ ...request, ...patch }).success).toBe(
      false,
    );
});
test('mantém os estados existentes e valida o motivo do bloqueio', () => {
  expect(statusInput.safeParse({ status: 'pending' }).success).toBe(false);
  expect(transitions.confirmed).toEqual(['cancelled', 'completed']);
  expect(transitions.cancelled).toEqual([]);
  expect(
    blockInput.safeParse({
      spaceId: '20000000-0000-4000-8000-000000000001',
      start: request.start,
      end: request.end,
      reason: ' ',
    }).success,
  ).toBe(false);
});
