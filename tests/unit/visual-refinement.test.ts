import { describe, expect, it } from 'vitest';
import {
  referenceSuffix,
  reservationIdFromReference,
  reservationReference,
} from '@/features/bookings/reference';
import { formatCivilDay, parseCivilDay } from '@/lib/civil-date';

describe('Apresentação brasileira do dia civil', () => {
  it('preserva o dia e a ordem de apresentação sem converter fuso', () => {
    expect(formatCivilDay('2026-12-11')).toBe('11/12/2026');
    expect(parseCivilDay('11/12/2026')).toBe('2026-12-11');
    expect(parseCivilDay('2026-12-11')).toBe('2026-12-11');
  });

  it('valida ano bissexto, formato e limites de calendário', () => {
    expect(parseCivilDay('29/02/2028')).toBe('2028-02-29');
    for (const input of [
      '29/02/2026',
      '31/04/2026',
      '13/22/2026',
      '31/12/1899',
      '01/01/9999',
      '2026-2-3',
    ]) {
      expect(parseCivilDay(input)).toBe('');
    }
  });
});

it('expõe uma referência de reserva legível e aceita a busca sem distinguir caixa', () => {
  const id = '40000000-0000-4000-8000-1234fabc0123';
  const code = reservationReference(id);
  expect(code).toMatch(/^EL-(?:[0-9A-Z]{5}-){4}[0-9A-Z]{6}$/u);
  expect(reservationIdFromReference(code.toLowerCase())).toBe(id);
  expect(referenceSuffix('el-1234-fabc-0123')).toBe('1234fabc0123');
  expect(referenceSuffix('EL-1234')).toBeNull();
});

it('distingue reservas com o mesmo sufixo legado e rejeita valores além de 128 bits', () => {
  const one = '40000000-0000-4000-8000-1234fabc0123';
  const two = '50000000-0000-4000-8000-1234fabc0123';
  expect(reservationReference(one)).not.toBe(reservationReference(two));
  expect(reservationIdFromReference(reservationReference(two))).toBe(two);
  expect(
    reservationIdFromReference('EL-ZZZZZ-ZZZZZ-ZZZZZ-ZZZZZ-ZZZZZZ'),
  ).toBeNull();
});
