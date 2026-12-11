import { expect, test } from 'vitest';
import {
  listInput,
  occupancyPercent,
  paymentInput,
  periodFromQuery,
  statusFor,
} from '../../src/features/finance/contracts';
import { financeCsv } from '../../src/features/finance/csv';

const now = new Date('2032-01-01T01:00:00Z');

test('calcula intervalos civis de São Paulo e a janela anterior de duração igual', () => {
  expect(periodFromQuery({ period: 'last30' }, now)).toMatchObject({
    current: { start: '2031-12-02', end: '2031-12-31' },
    previous: { start: '2031-11-02', end: '2031-12-01' },
  });
  expect(
    periodFromQuery(
      { period: 'custom', start: '2032-02-28', end: '2032-03-01' },
      now,
    ).previous,
  ).toEqual({ start: '2032-02-25', end: '2032-02-27' });
  expect(periodFromQuery({ period: 'year' }, now).current).toEqual({
    start: '2031-01-01',
    end: '2031-12-31',
  });
  expect(
    periodFromQuery(
      { period: 'custom', start: '2030-02-29', end: '2030-03-01' },
      now,
    ).error,
  ).toBeTruthy();
  expect(
    listInput.safeParse({ start: '2030-01-02', end: '2030-01-01' }).success,
  ).toBe(false);
});

test('mantém centavos inteiros, distingue saldos e evita divisão por zero na ocupação', () => {
  expect(occupancyPercent(3, 8)).toBe(37.5);
  expect(occupancyPercent(0, 0)).toBeNull();
  expect([0, 20, 100].map((received) => statusFor(100, received))).toEqual([
    'open',
    'partial',
    'paid',
  ]);
  const payment = { amountCents: 12345, method: 'pix', day: '2031-12-31' };
  expect(paymentInput.safeParse(payment).success).toBe(true);
  for (const patch of [
    { amountCents: -3 },
    { amountCents: 0.5 },
    { amountCents: 0 },
    { method: 'Pix' },
    { day: '2030-02-29' },
    { agreed: 1 },
  ])
    expect(paymentInput.safeParse({ ...payment, ...patch }).success).toBe(
      false,
    );
});

test('protege células de texto, separadores, aspas e caracteres de controle no CSV', () => {
  const result = financeCsv([
    [' =2+2', '＋2', '"Nome; Sobrenome"', '\t@teste', -300],
  ]);
  expect(result).toBe(
    '\ufeff"’ =2+2";"’＋2";"""Nome; Sobrenome""";"’ @teste";-300\r\n',
  );
});
