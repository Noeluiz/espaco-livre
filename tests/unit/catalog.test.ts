import { expect, test } from 'vitest';
import {
  catalogFilters,
  catalogQuery,
  categoryFor,
  detailUrl,
  literalPattern,
  publicSlug,
} from '../../src/features/catalog/filters';
import {
  mapLocationInput,
  publicPoint,
} from '../../src/features/spaces/map-location';

test('valida e preserva os filtros, a ordenação, a página e a vista na URL', () => {
  const filters = catalogFilters({
    q: '  Campinas ',
    cidade: 'Campinas',
    uf: 'SP',
    categoria: 'chacaras',
    convidados: '60',
    min: '1.200,50',
    max: '0',
    comodidade: ['piscina', 'cozinha', 'piscina'],
    ordem: 'maior-preco',
    pagina: '2',
    vista: 'mapa',
  });
  expect(filters).toMatchObject({
    term: 'Campinas',
    min: 0,
    max: 120050,
    page: 2,
    view: 'mapa',
    amenitySlugs: ['cozinha', 'piscina'],
  });
  const params = new URLSearchParams(catalogQuery(filters));
  expect(
    catalogFilters({
      ...Object.fromEntries(params),
      comodidade: params.getAll('comodidade'),
    }),
  ).toEqual(filters);
  expect(detailUrl('salao', filters)).toContain('/espacos/salao?q=Campinas');
});

test('normaliza categorias existentes, preserva busca literal e descarta filtros inválidos', () => {
  expect(categoryFor(' Área de Lazer ')?.id).toBe('ao-ar-livre');
  expect(categoryFor('Salão de festas')?.id).toBe('saloes');
  expect(literalPattern('Café_%')).toBe('%cafe\\_\\%%');
  expect(publicSlug.safeParse('../admin').success).toBe(false);
  expect(
    catalogFilters({
      q: ['primeiro', 'segundo'],
      convidados: '0',
      uf: 'ZZ',
      max: '-1',
      pagina: '9999999999',
      ordem: 'recentes',
      vista: 'outro',
      comodidade: '<x>',
    }),
  ).toMatchObject({
    term: '',
    guests: undefined,
    state: undefined,
    max: undefined,
    page: 1,
    sort: 'nome',
    view: 'lista',
    amenitySlugs: [],
  });
});

test('valida a autorização do ponto e conserva somente os décimos de grau', () => {
  expect(
    mapLocationInput.parse({
      enabled: true,
      latitude: '-22,91234',
      longitude: '-47.05432',
    }),
  ).toEqual({ publicLatitude: -229, publicLongitude: -471 });
  expect(
    mapLocationInput.parse({
      enabled: false,
      latitude: '-22,9',
      longitude: '-47,1',
    }),
  ).toEqual({ publicLatitude: null, publicLongitude: null });
  expect(publicPoint(-229, -471)).toEqual({
    latitude: -22.9,
    longitude: -47.1,
  });
  expect(publicPoint(-229, null)).toBeNull();
  expect(publicPoint(901, 0)).toBeNull();
  expect(publicPoint(7.1, 1)).toBeNull();
  for (const [latitude, longitude] of [
    ['-91', '0'],
    ['0', '181'],
    ['1e2', '0'],
    ['', '0'],
  ])
    expect(
      mapLocationInput.safeParse({ enabled: true, latitude, longitude })
        .success,
    ).toBe(false);
});
