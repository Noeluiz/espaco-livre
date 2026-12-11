import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { seedPublicCatalog } from '../../src/features/catalog/demo-seed';
import { catalogFilters } from '../../src/features/catalog/filters';
import {
  browseCatalog,
  catalogFacets,
  featuredSpaces,
  getPublicSpace,
  indexableSpaceSlugs,
  publicImageReference,
  similarSpaces,
} from '../../src/features/catalog/queries';
import { imageStorage } from '../../src/features/spaces/storage';
import { seedDevelopment, seedManagedSpaces } from '../../src/server/db/seed';
import { spaceImages, spaces, users } from '../../src/server/db/schema';
import { openScratchDatabase } from '../support/postgres';

let scratch: Awaited<ReturnType<typeof openScratchDatabase>>;
const serra = 'chacara-exemplo-serra';
const serraPhoto = '50000000-0000-4000-8000-000000000001';
const valePhoto = '50000000-0000-4000-8000-000000000002';

beforeAll(async () => {
  scratch = await openScratchDatabase();
  await migrate(scratch.db, { migrationsFolder: './drizzle' });
  await seedDevelopment(scratch.db);
  await seedManagedSpaces(scratch.db);
  await seedPublicCatalog(scratch.db);
});
afterAll(async () => scratch?.close());

test('marca fixtures e publica no sitemap somente espaços ativos sem dados de demonstração', async () => {
  expect((await getPublicSpace(scratch.db, serra))?.demonstration).toBe(true);
  expect(await indexableSpaceSlugs(scratch.db)).toEqual([]);
  const [{ id: ownerId }] = await scratch.db
    .insert(users)
    .values({
      name: 'Titular fictício do teste',
      email: 'sitemap@example.test',
    })
    .returning({ id: users.id });
  const space = {
    ownerId,
    name: 'Fixture do teste',
    description: 'Registro temporário para o sitemap',
    capacity: 10,
    priceCents: 1000,
  };
  const added = await scratch.db
    .insert(spaces)
    .values([
      { ...space, slug: 'fixture-publicavel', isActive: true },
      { ...space, slug: 'fixture-privado', isActive: false },
      { ...space, slug: 'fixture-com-foto-demo', isActive: true },
    ])
    .returning({ id: spaces.id });
  try {
    await scratch.db.insert(spaceImages).values({
      spaceId: added[2].id,
      url: 'demo:sitio',
      altText: 'Foto ilustrativa',
      position: 0,
    });
    expect(await indexableSpaceSlugs(scratch.db)).toEqual([
      { slug: 'fixture-publicavel' },
    ]);
    expect(
      (await getPublicSpace(scratch.db, 'fixture-publicavel'))?.demonstration,
    ).toBe(false);
    expect(
      (await getPublicSpace(scratch.db, 'fixture-com-foto-demo'))
        ?.demonstration,
    ).toBe(true);
  } finally {
    await scratch.db
      .delete(spaceImages)
      .where(eq(spaceImages.spaceId, added[2].id));
    await scratch.db.delete(spaces).where(eq(spaces.ownerId, ownerId));
    await scratch.db.delete(users).where(eq(users.id, ownerId));
  }
});

test('lista ativos com paginação consistente e sem carregar o conjunto inteiro', async () => {
  const first = await browseCatalog(scratch.db, catalogFilters({}));
  const last = await browseCatalog(
    scratch.db,
    catalogFilters({ pagina: '99' }),
  );
  expect(first).toMatchObject({ total: 10, page: 1, totalPages: 2 });
  expect(last).toMatchObject({ total: 10, page: 2, totalPages: 2 });
  expect(first.rows).toHaveLength(9);
  expect(last.rows).toHaveLength(1);
  const all = [...first.rows, ...last.rows];
  expect(new Set(all.map(({ slug }) => slug)).size).toBe(10);
  expect(all.map(({ slug }) => slug)).not.toContain('area-exemplo-ipe');
  expect(all.filter(({ point }) => point)).toHaveLength(9);
  expect(await featuredSpaces(scratch.db)).toHaveLength(3);
  const covers = await scratch.pool.query(`
    select count(distinct images.url)::int as total
    from spaces join space_images images on images.space_id = spaces.id and images.position = 0
    where is_active
  `);
  expect(covers.rows[0].total).toBe(10);
});

test('combina filtros de pesquisa, categoria, cidade, UF, capacidade, diária e comodidades', async () => {
  const query = catalogFilters({
    q: 'CHACARA',
    categoria: 'chacaras',
    uf: 'SP',
    cidade: 'campinas',
    convidados: '70',
    max: '1.000,00',
    min: '800',
    comodidade: ['piscina', 'cozinha'],
    ordem: 'maior-preco',
  });
  const result = await browseCatalog(scratch.db, query);
  expect(result.total).toBe(1);
  expect(result.rows[0]).toMatchObject({
    slug: serra,
    priceCents: 85000,
    point: { latitude: -22.9, longitude: -47.1 },
  });
  expect(
    (
      await browseCatalog(scratch.db, {
        ...query,
        amenitySlugs: ['wifi', 'piscina'],
      })
    ).total,
  ).toBe(0);
  expect(
    (await browseCatalog(scratch.db, catalogFilters({ q: '%' }))).total,
  ).toBe(0);
  expect((await catalogFacets(scratch.db)).categories).toHaveLength(6);
});

test('projeta pontos de outras páginas somente na vista de mapa e reaplica os filtros', async () => {
  const plain = await browseCatalog(scratch.db, catalogFilters({}));
  expect(plain.mapSpaces).toEqual([]);
  const first = await browseCatalog(
    scratch.db,
    catalogFilters({ vista: 'mapa' }),
  );
  const next = await browseCatalog(
    scratch.db,
    catalogFilters({ vista: 'mapa', pagina: '2' }),
  );
  expect(first.mapSpaces).toHaveLength(9);
  expect(new Set(first.mapSpaces.map(({ slug }) => slug))).toEqual(
    new Set(next.mapSpaces.map(({ slug }) => slug)),
  );
  expect(first.mapLimited).toBe(false);
  const filtered = await browseCatalog(
    scratch.db,
    catalogFilters({ vista: 'mapa', uf: 'SP', comodidade: 'piscina' }),
  );
  expect(filtered.mapSpaces.map(({ slug }) => slug)).toEqual([serra]);
  expect(JSON.stringify(first.mapSpaces)).not.toMatch(
    /example\.test|demo:|ownerId|address/,
  );
});

test('sugere espaços ativos de categoria ou cidade em comum, excluindo o atual', async () => {
  const current = await getPublicSpace(scratch.db, 'salao-exemplo-jardim');
  expect(current).toBeTruthy();
  const result = await similarSpaces(scratch.db, current!);
  expect(result.map(({ slug }) => slug)).toEqual([
    'salao-exemplo-vale',
    'salao-mirante-do-vale',
  ]);
  expect(result.every(({ category }) => category === current?.category)).toBe(
    true,
  );
});

test('limita a consulta de pontos preservando os cards localizáveis da página atual', async () => {
  await scratch.pool.query(`
    insert into spaces (owner_id, slug, name, description, capacity, price_cents, public_latitude_tenths, public_longitude_tenths)
    select (select owner_id from spaces where slug = 'chacara-exemplo-serra'),
      'limite-mapa-' || n, 'LimiteMapa Registros ' || lpad(n::text, 2, '0'), 'Espaço fictício', 10, 10000, -229, -471
    from generate_series(1, 45) as n
  `);
  try {
    const result = await browseCatalog(
      scratch.db,
      catalogFilters({ q: 'LimiteMapa', pagina: '5', vista: 'mapa' }),
    );
    expect(result).toMatchObject({ total: 45, page: 5, mapLimited: true });
    expect(result.mapSpaces).toHaveLength(36);
    expect(new Set(result.mapSpaces.map(({ slug }) => slug)).size).toBe(36);
    expect(result.mapSpaces.slice(0, 9)).toEqual(result.rows);
  } finally {
    await scratch.pool.query(
      "delete from spaces where slug like 'limite-mapa-%'",
    );
  }
});

test('ordena preços nos dois sentidos usando desempate estável', async () => {
  for (const [ordem, direction] of [
    ['menor-preco', 1],
    ['maior-preco', -1],
  ] as const) {
    const prices = (
      await browseCatalog(scratch.db, catalogFilters({ ordem }))
    ).rows.map(({ priceCents }) => priceCents);
    expect(prices).toEqual([...prices].sort((a, b) => (a - b) * direction));
  }
});

test('expõe detalhes, comodidades e mídia publicada sem dados privados', async () => {
  await scratch.db
    .update(spaces)
    .set({ address: 'Endereço privado do teste, 100' })
    .where(eq(spaces.slug, serra));
  const result = await getPublicSpace(scratch.db, serra);
  expect(result?.amenities.map(({ slug }) => slug)).toContain('piscina');
  expect(result?.photos).toHaveLength(2);
  expect(result?.photos[0].url).toContain(
    '/api/catalogo/espacos/' + serra + '/fotos/',
  );
  expect(result).not.toHaveProperty('ownerId');
  expect(JSON.stringify(result)).not.toMatch(
    /Endereço privado|example\.test|demo:|local:|customer|reservation|ownerId/,
  );
  const reference = await publicImageReference(scratch.db, serra, serraPhoto);
  expect(reference).toBeTruthy();
  expect((await imageStorage().read(reference!))?.length).toBeGreaterThan(100);
  expect(await publicImageReference(scratch.db, serra, valePhoto)).toBeNull();
});

test('inativar retira acesso público aos detalhes e à foto, preservando a mídia administrativa', async () => {
  expect(await getPublicSpace(scratch.db, 'inexistente')).toBeNull();
  expect(
    await getPublicSpace(scratch.db, 'estudio-demonstracao-inativo'),
  ).toBeNull();
  await scratch.db
    .update(spaces)
    .set({ isActive: false })
    .where(eq(spaces.slug, serra));
  try {
    expect(await getPublicSpace(scratch.db, serra)).toBeNull();
    expect(
      await publicImageReference(scratch.db, serra, serraPhoto),
    ).toBeNull();
    expect(await imageStorage().read('demo:chacara-serra')).toBeTruthy();
  } finally {
    await scratch.db
      .update(spaces)
      .set({ isActive: true })
      .where(eq(spaces.slug, serra));
  }
});

test('bloqueia coordenadas parciais e fora da faixa e preserva a opção de ocultar no seed', async () => {
  await expect(
    scratch.db
      .update(spaces)
      .set({ publicLatitude: 1000 })
      .where(eq(spaces.slug, serra)),
  ).rejects.toBeDefined();
  await expect(
    scratch.db
      .update(spaces)
      .set({ publicLongitude: null })
      .where(eq(spaces.slug, serra)),
  ).rejects.toBeDefined();
  await scratch.db
    .update(spaces)
    .set({ publicLatitude: null, publicLongitude: null })
    .where(eq(spaces.slug, serra));
  await seedPublicCatalog(scratch.db);
  await seedPublicCatalog(scratch.db);
  expect((await getPublicSpace(scratch.db, serra))?.point).toBeNull();
  expect(
    (await scratch.pool.query('select count(*)::int as total from spaces'))
      .rows[0].total,
  ).toBe(12);
});
