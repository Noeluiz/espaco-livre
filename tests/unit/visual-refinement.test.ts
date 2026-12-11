import { describe, expect, it } from 'vitest';
import {
  referenceSuffix,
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
  const code = reservationReference('40000000-0000-4000-8000-1234fabc0123');
  expect(code).toBe('EL-1234-FABC-0123');
  expect(referenceSuffix(code.toLowerCase())).toBe('1234fabc0123');
  expect(referenceSuffix('EL-1234')).toBeNull();
});
