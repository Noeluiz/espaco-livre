import { describe, expect, test } from 'vitest';
import {
  formatSpacePrice,
  priceInReais,
  spaceFilters,
  spaceInput,
  spaceListUrl,
} from '../../src/features/spaces/schema';

const valid = {
  name: ' Salão Vida ',
  description: ' Encontros ',
  category: '',
  address: '',
  city: ' Campinas ',
  state: 'SP',
  capacity: '50',
  price: '1.250,05',
  usageRules: '',
  isActive: false,
  amenityIds: [],
  images: [],
  revision: null,
};

describe('contrato dos espaços', () => {
  test.each([
    ['1.250,05', 125005],
    ['49,5', 4950],
    ['0', 0],
    ['21474836,47', 2147483647],
  ])('converte %s para centavos inteiros', (price, cents) => {
    expect(priceInReais.parse(price)).toBe(cents);
  });

  test.each(['-1', '2e5', '1,005', '12.34', '21474836,48', 'NaN'])(
    'recusa a diária inválida %s',
    (price) => {
      expect(priceInReais.safeParse(price).success).toBe(false);
    },
  );

  test('normaliza o cadastro e valida nome, cidade, UF, capacidade e proprietário', () => {
    expect(spaceInput.parse(valid)).toMatchObject({
      name: 'Salão Vida',
      city: 'Campinas',
      capacity: 50,
      price: 125005,
    });
    for (const invalid of [
      { name: '  ' },
      { description: '' },
      { city: '' },
      { state: 'XX' },
      { capacity: '0' },
      { capacity: '2.5' },
      { capacity: '2147483648' },
      { isActive: 'false' },
      { ownerId: 'outro' },
    ])
      expect(spaceInput.safeParse({ ...valid, ...invalid }).success).toBe(
        false,
      );
    expect(formatSpacePrice(125005)).toMatch(/R\$\s1\.250,05/);
  });

  test('mantém a busca e o status ao trocar de página e normaliza parâmetros inválidos', () => {
    const filters = spaceFilters({
      q: ' Salão Vida ',
      status: 'ativos',
      pagina: '2',
    });
    expect(spaceListUrl(filters)).toBe(
      '/admin/espacos?q=Sal%C3%A3o+Vida&status=ativos&pagina=2',
    );
    expect(
      spaceFilters({ q: ['x', 'y'], status: 'all', pagina: '-1' }),
    ).toEqual({ search: '', status: 'todos', page: 1 });
  });
});
