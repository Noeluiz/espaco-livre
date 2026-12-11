import { randomUUID } from 'node:crypto';
import { mkdtemp, readdir, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { eq } from 'drizzle-orm';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import {
  getManagedSpace,
  getSpaceImage,
  listAmenities,
  listManagedSpaces,
  saveManagedSpace,
} from '../../src/features/spaces/management';
import { spaceInput, type SpaceDraft } from '../../src/features/spaces/schema';
import {
  localImageStorage,
  type SpaceImageStorage,
} from '../../src/features/spaces/storage';
import { spaceImages, spaces } from '../../src/server/db/schema';
import { seedDevelopment, seedManagedSpaces } from '../../src/server/db/seed';
import { openScratchDatabase } from '../support/postgres';

const serra = {
  id: '10000000-0000-4000-8000-000000000001',
  email: 'serra@example.test',
  name: 'Exemplo Serra',
};
const vale = {
  id: '10000000-0000-4000-8000-000000000002',
  email: 'vale@example.test',
  name: 'Exemplo Vale',
};
const serraSpace = '20000000-0000-4000-8000-000000000001';
const valeSpace = '20000000-0000-4000-8000-000000000002';
const base: SpaceDraft = {
  name: 'Espaço Campo de Ensaio',
  description: 'Encontro fictício.',
  category: 'Área de lazer',
  address: 'Via Exemplo, 100',
  city: 'Campinas',
  state: 'SP',
  usageRules: 'Encerrar às 21h.',
  capacity: '50',
  price: '850,39',
  isActive: false,
  amenityIds: [],
  images: [],
  revision: null,
};

let scratch: Awaited<ReturnType<typeof openScratchDatabase>>;
let storage: SpaceImageStorage;
let directory: string;
let photo: File;

beforeAll(async () => {
  scratch = await openScratchDatabase();
  directory = await mkdtemp(join(tmpdir(), 'espaco-livre-images-'));
  storage = localImageStorage(directory);
  await migrate(scratch.db, { migrationsFolder: './drizzle' });
  await seedDevelopment(scratch.db);
  await seedManagedSpaces(scratch.db);
  const png = await sharp({
    create: { width: 16, height: 16, channels: 3, background: '#245645' },
  })
    .png()
    .toBuffer();
  photo = new File([new Uint8Array(png)], 'foto.png', { type: 'image/png' });
});

afterAll(async () => {
  try {
    if (directory) {
      for (const name of await readdir(directory))
        await storage.remove('local:' + name.replace(/\.webp$/, ''));
      await rmdir(directory);
    }
  } finally {
    await scratch?.close();
  }
});

const fileEntry = (altText: string) => ({
  id: randomUUID(),
  kind: 'upload' as const,
  altText,
});
const create = (
  draft: Partial<SpaceDraft> = {},
  files = new Map<string, File>(),
  key?: string,
) =>
  saveManagedSpace(
    scratch.db,
    storage,
    serra,
    null,
    spaceInput.parse({ ...base, ...draft }),
    files,
    key,
  );

describe('gestão de espaços no PostgreSQL', () => {
  test('cadastra e repete a mesma operação sem duplicar espaço, arquivo ou vínculos', async () => {
    const [amenity] = await listAmenities(scratch.db);
    const image = fileEntry('Vista externa');
    const facts = { amenityIds: [amenity.id], images: [image] };
    const files = new Map([[image.id, photo]]);
    const key = randomUUID();
    const before = (await readdir(directory)).length;
    const [first, repeat] = await Promise.all([
      create(facts, files, key),
      create(facts, files, key),
    ]);
    expect(first).toBe(repeat);
    const owned = await getManagedSpace(scratch.db, serra, first);
    expect(owned).toMatchObject({
      name: base.name,
      priceCents: 85039,
      city: 'Campinas',
      capacity: 50,
      amenityIds: [amenity.id],
      isActive: false,
    });
    expect(owned?.images).toHaveLength(1);
    expect((await readdir(directory)).length).toBe(before + 1);
    expect(await getManagedSpace(scratch.db, vale, first)).toBeNull();
  });

  test('combina busca literal, status e paginação dentro da conta', async () => {
    await scratch.db.insert(spaces).values(
      Array.from({ length: 11 }, (_, i) => ({
        ownerId: i === 10 ? vale.id : serra.id,
        slug: 'pagina-' + i,
        name: 'Pomar % Teste ' + i,
        description: 'Pesquisa.',
        priceCents: 100,
        capacity: 10,
        isActive: i !== 9,
      })),
    );
    await scratch.db.insert(spaces).values({
      ownerId: serra.id,
      slug: 'pagina-fora',
      name: 'Pomar qualquer Teste',
      description: 'Fora.',
      priceCents: 1,
      capacity: 1,
    });
    const first = await listManagedSpaces(scratch.db, serra, {
      search: 'pomar % teste',
      status: 'ativos',
      page: 1,
    });
    const last = await listManagedSpaces(scratch.db, serra, {
      search: 'pomar % teste',
      status: 'ativos',
      page: 20,
    });
    expect(first).toMatchObject({ page: 1, total: 9, totalPages: 2 });
    expect(first.rows).toHaveLength(8);
    expect(last).toMatchObject({ page: 2, total: 9, totalPages: 2 });
    expect(last.rows).toHaveLength(1);
    expect(first.rows.map(({ id }) => id)).not.toContain(last.rows[0].id);
    expect(
      (
        await listManagedSpaces(scratch.db, serra, {
          search: 'Pomar %',
          status: 'inativos',
          page: 1,
        })
      ).total,
    ).toBe(1);
  });

  test('edita amenidades e imagens, muda a capa, reordena e remove', async () => {
    const items = await listAmenities(scratch.db);
    const a = fileEntry('Piscina');
    const b = fileEntry('Varanda');
    const id = await create(
      { name: 'Galeria de teste', amenityIds: [items[0].id], images: [a, b] },
      new Map([
        [a.id, photo],
        [b.id, photo],
      ]),
    );
    const initial = (await getManagedSpace(scratch.db, serra, id))!;
    const [oldCover, newCover] = initial.images;
    const c = fileEntry('Sala');
    await saveManagedSpace(
      scratch.db,
      storage,
      serra,
      id,
      spaceInput.parse({
        ...base,
        name: 'Galeria editada',
        revision: initial.revision,
        amenityIds: [items[1].id],
        images: [
          { kind: 'stored', id: newCover.id, altText: 'Varanda principal' },
          c,
        ],
      }),
      new Map([[c.id, photo]]),
    );
    const updated = (await getManagedSpace(scratch.db, serra, id))!;
    expect(updated).toMatchObject({
      name: 'Galeria editada',
      amenityIds: [items[1].id],
    });
    expect(updated.images.map(({ altText }) => altText)).toEqual([
      'Varanda principal',
      'Sala',
    ]);
    expect(await getSpaceImage(scratch.db, serra, id, oldCover.id)).toBeNull();
    expect(await storage.read(oldCover.reference)).toBeNull();
    const cover = await storage.read(newCover.reference);
    expect((await sharp(cover!).metadata()).format).toBe('webp');
    expect(
      (
        await listManagedSpaces(scratch.db, serra, {
          search: 'Galeria editada',
          status: 'todos',
          page: 1,
        })
      ).rows[0].imageId,
    ).toBe(newCover.id);
  });

  test('recusa consulta, edição e associação de imagens pertencentes a outro espaço', async () => {
    const own = (await getManagedSpace(scratch.db, serra, serraSpace))!;
    const foreign = (await getManagedSpace(scratch.db, vale, valeSpace))!;
    expect(await getManagedSpace(scratch.db, serra, valeSpace)).toBeNull();
    expect(
      await getSpaceImage(scratch.db, serra, valeSpace, foreign.images[0].id),
    ).toBeNull();
    expect(
      await getSpaceImage(scratch.db, serra, serraSpace, foreign.images[0].id),
    ).toBeNull();
    await expect(
      saveManagedSpace(
        scratch.db,
        storage,
        serra,
        valeSpace,
        spaceInput.parse({ ...base, revision: foreign.revision }),
        new Map(),
      ),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      saveManagedSpace(
        scratch.db,
        storage,
        serra,
        serraSpace,
        spaceInput.parse({
          ...base,
          revision: own.revision,
          images: [
            { kind: 'stored', id: foreign.images[0].id, altText: 'Foto' },
          ],
        }),
        new Map(),
      ),
    ).rejects.toMatchObject({ status: 404 });
    expect(await getManagedSpace(scratch.db, vale, valeSpace)).toEqual(foreign);
  });

  test('recusa arquivo corrompido, tamanho excessivo e comodidades inexistentes sem persistir', async () => {
    const filesBefore = await readdir(directory);
    const image = fileEntry('Conteúdo inválido');
    for (const [file, status] of [
      [new File(['arquivo'], 'foto.png', { type: 'image/png' }), 400],
      [
        new File(
          [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0])],
          'truncada.png',
          { type: 'image/png' },
        ),
        400,
      ],
      [
        new File([new Uint8Array(4 * 1024 * 1024 + 1)], 'grande.png', {
          type: 'image/png',
        }),
        413,
      ],
    ] as const)
      await expect(
        create(
          { name: 'Nunca persistido', images: [image] },
          new Map([[image.id, file]]),
        ),
      ).rejects.toMatchObject({ status });
    await expect(
      create({ name: 'Nunca persistido', amenityIds: [randomUUID()] }),
    ).rejects.toMatchObject({ status: 400 });
    expect(
      (
        await listManagedSpaces(scratch.db, serra, {
          search: 'Nunca persistido',
          status: 'todos',
          page: 1,
        })
      ).total,
    ).toBe(0);
    expect(await readdir(directory)).toEqual(filesBefore);
  });

  test('preserva reservas, pagamentos e ocupações ao alternar a visibilidade', async () => {
    const related = () =>
      scratch.pool.query(
        'select r.id, r.status, p.id as payment, o.id as occupancy from reservations r left join payments p on p.reservation_id = r.id left join occupancies o on o.reservation_id = r.id where r.space_id = $1 order by r.id',
        [serraSpace],
      );
    const before = (await related()).rows;
    expect(before.some(({ status }) => status === 'confirmed')).toBe(true);
    for (const isActive of [false, true]) {
      const current = (await getManagedSpace(scratch.db, serra, serraSpace))!;
      await saveManagedSpace(
        scratch.db,
        storage,
        serra,
        serraSpace,
        spaceInput.parse({
          ...base,
          name: current.name,
          revision: current.revision,
          amenityIds: current.amenityIds,
          isActive,
          images: current.images.map(({ id, altText }) => ({
            kind: 'stored',
            id,
            altText,
          })),
        }),
        new Map(),
      );
      expect(
        (await getManagedSpace(scratch.db, serra, serraSpace))?.isActive,
      ).toBe(isActive);
      expect((await related()).rows).toEqual(before);
    }
  });

  test('resolve duas edições simultâneas da mesma revisão com um conflito', async () => {
    const id = await create();
    const { revision } = (await getManagedSpace(scratch.db, serra, id))!;
    const save = (name: string) =>
      saveManagedSpace(
        scratch.db,
        storage,
        serra,
        id,
        spaceInput.parse({ ...base, name, revision }),
        new Map(),
      );
    const results = await Promise.allSettled([
      save('Revisão 1'),
      save('Revisão 2'),
    ]);
    expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(
      1,
    );
    expect(results.find(({ status }) => status === 'rejected')).toMatchObject({
      reason: { status: 409 },
    });
    expect((await getManagedSpace(scratch.db, serra, id))?.name).toMatch(
      /^Revisão [12]$/,
    );
  });

  test('reverte mudança e arquivos novos quando a gravação de metadados falha', async () => {
    const id = await create({ name: 'Reversão original' });
    const current = (await getManagedSpace(scratch.db, serra, id))!;
    const before = await readdir(directory);
    const file = fileEntry('Rejeitar na gravação');
    await scratch.pool.query(
      "ALTER TABLE space_images ADD CONSTRAINT test_save_failure CHECK (alt_text <> 'Rejeitar na gravação')",
    );
    try {
      await expect(
        saveManagedSpace(
          scratch.db,
          storage,
          serra,
          id,
          spaceInput.parse({
            ...base,
            name: 'Reversão editada',
            revision: current.revision,
            images: [file],
          }),
          new Map([[file.id, photo]]),
        ),
      ).rejects.toBeDefined();
      expect(await getManagedSpace(scratch.db, serra, id)).toEqual(current);
      expect(await readdir(directory)).toEqual(before);
    } finally {
      await scratch.pool.query(
        'ALTER TABLE space_images DROP CONSTRAINT test_save_failure',
      );
    }
  });

  test('mantém o seed idempotente e preserva edição e retirada da foto de demonstração', async () => {
    const id = '20000000-0000-4000-8000-000000000004';
    await scratch.db
      .update(spaces)
      .set({ name: 'Área renomeada' })
      .where(eq(spaces.id, id));
    await scratch.db.delete(spaceImages).where(eq(spaceImages.spaceId, id));
    await seedDevelopment(scratch.db);
    await seedManagedSpaces(scratch.db);
    await seedManagedSpaces(scratch.db);
    expect(await getManagedSpace(scratch.db, serra, id)).toMatchObject({
      name: 'Área renomeada',
      images: [],
    });
    expect(await listAmenities(scratch.db)).toHaveLength(8);
  });
});
