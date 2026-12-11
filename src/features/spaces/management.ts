import { createHash, randomUUID } from 'node:crypto';
import { and, asc, count, eq, ilike, inArray, sql } from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import {
  amenities,
  spaceAmenities,
  spaceImages,
  spaces,
} from '../../server/db/schema';
import type { Owner } from '../../server/auth/owners';
import { SpaceIssue } from './errors';
import { spacePageSize, type SpaceFilters, type SpaceInput } from './schema';
import { normalizeSpaceImage, type SpaceImageStorage } from './storage';

const ownerSpace = (owner: Owner, id: string) =>
  and(eq(spaces.id, id), eq(spaces.ownerId, owner.id));
const revisionColumn = sql<string>`${spaces.updatedAt}::text`;
const snapshot = {
  isolationLevel: 'repeatable read',
  accessMode: 'read only',
} as const;

export function listManagedSpaces(
  db: Database,
  owner: Owner,
  filters: SpaceFilters,
) {
  const literalSearch = filters.search.replace(
    /[\\%_]/g,
    (character) => '\\' + character,
  );
  const where = and(
    eq(spaces.ownerId, owner.id),
    literalSearch ? ilike(spaces.name, '%' + literalSearch + '%') : undefined,
    filters.status === 'todos'
      ? undefined
      : eq(spaces.isActive, filters.status === 'ativos'),
  );
  return db.transaction(async (tx) => {
    const [{ total }] = await tx
      .select({ total: count() })
      .from(spaces)
      .where(where);
    const totalPages = Math.max(1, Math.ceil(total / spacePageSize));
    const page = Math.min(filters.page, totalPages);
    const rows = await tx
      .select({
        id: spaces.id,
        name: spaces.name,
        city: spaces.city,
        state: spaces.state,
        category: spaces.category,
        capacity: spaces.capacity,
        priceCents: spaces.priceCents,
        isActive: spaces.isActive,
        imageId: spaceImages.id,
        imageRef: spaceImages.url,
        imageAlt: spaceImages.altText,
      })
      .from(spaces)
      .leftJoin(
        spaceImages,
        and(
          eq(spaceImages.spaceId, spaces.id),
          eq(
            spaceImages.position,
            sql`(select min(cover.position) from space_images cover where cover.space_id = ${spaces.id})`,
          ),
        ),
      )
      .where(where)
      .orderBy(asc(spaces.name), asc(spaces.id))
      .limit(spacePageSize)
      .offset((page - 1) * spacePageSize);
    return { rows, total, page, totalPages };
  }, snapshot);
}

export function listAmenities(db: Database) {
  return db
    .select({ id: amenities.id, name: amenities.name })
    .from(amenities)
    .orderBy(asc(amenities.name), asc(amenities.id));
}

export function getManagedSpace(db: Database, owner: Owner, id: string) {
  return db.transaction(async (tx) => {
    const [space] = await tx
      .select({
        id: spaces.id,
        name: spaces.name,
        description: spaces.description,
        category: spaces.category,
        address: spaces.address,
        city: spaces.city,
        state: spaces.state,
        usageRules: spaces.usageRules,
        publicLatitude: spaces.publicLatitude,
        publicLongitude: spaces.publicLongitude,
        capacity: spaces.capacity,
        priceCents: spaces.priceCents,
        isActive: spaces.isActive,
        revision: revisionColumn,
      })
      .from(spaces)
      .where(ownerSpace(owner, id));
    if (!space) return null;
    const links = await tx
      .select({ id: spaceAmenities.amenityId })
      .from(spaceAmenities)
      .where(eq(spaceAmenities.spaceId, id));
    const images = await tx
      .select({
        id: spaceImages.id,
        reference: spaceImages.url,
        altText: spaceImages.altText,
      })
      .from(spaceImages)
      .where(eq(spaceImages.spaceId, id))
      .orderBy(asc(spaceImages.position));
    return {
      ...space,
      images,
      amenityIds: links.map(({ id: amenity }) => amenity),
    };
  }, snapshot);
}

export async function getSpaceImage(
  db: Database,
  owner: Owner,
  id: string,
  image: string,
) {
  const [row] = await db
    .select({ reference: spaceImages.url })
    .from(spaceImages)
    .innerJoin(spaces, eq(spaceImages.spaceId, spaces.id))
    .where(and(ownerSpace(owner, id), eq(spaceImages.id, image)));
  return row?.reference ?? null;
}

async function removeFiles(storage: SpaceImageStorage, references: string[]) {
  // Em caso de falha de remoção, a manutenção offline pode reconciliar o arquivo.
  await Promise.allSettled(
    references.map((reference) => storage.remove(reference)),
  );
}

function creationId(owner: Owner, key: string) {
  const hexadecimal = createHash('sha256')
    .update(owner.id + ':' + key)
    .digest('hex');
  return [
    hexadecimal.slice(0, 8),
    hexadecimal.slice(8, 12),
    '4' + hexadecimal.slice(13, 16),
    '8' + hexadecimal.slice(17, 20),
    hexadecimal.slice(20, 32),
  ].join('-');
}

export async function saveManagedSpace(
  db: Database,
  storage: SpaceImageStorage,
  owner: Owner,
  id: string | null,
  input: SpaceInput,
  uploadFiles: Map<string, File>,
  creationKey: string = randomUUID(),
) {
  const targetId = id ?? creationId(owner, creationKey);
  if (id) {
    const [owned] = await db
      .select({ id: spaces.id })
      .from(spaces)
      .where(ownerSpace(owner, id));
    if (!owned) throw new SpaceIssue(404, 'Espaço não encontrado.');
  } else if (
    input.revision !== null ||
    input.images.some((image) => image.kind === 'stored')
  ) {
    throw new SpaceIssue(400, 'O cadastro aceita somente imagens novas.');
  }

  const uploads = new Map<string, Buffer>();
  for (const image of input.images) {
    if (image.kind === 'upload') {
      const file = uploadFiles.get(image.id);
      if (!file)
        throw new SpaceIssue(400, 'Uma das imagens selecionadas está ausente.');
      uploads.set(image.id, await normalizeSpaceImage(file));
    }
  }
  const newReferences: string[] = [];
  let awaitingCommit = false;
  try {
    const result = await db.transaction(async (tx) => {
      if (id) {
        const [current] = await tx
          .select({ revision: revisionColumn })
          .from(spaces)
          .where(ownerSpace(owner, id))
          .for('update');
        if (!current) throw new SpaceIssue(404, 'Espaço não encontrado.');
        if (current.revision !== input.revision)
          throw new SpaceIssue(
            409,
            'Este espaço foi alterado em outra aba. Abra a versão atual antes de salvar.',
          );
      }

      const {
        amenityIds,
        images,
        price: priceCents,
        name,
        description,
        category,
        address,
        city,
        state,
        capacity,
        usageRules,
        isActive,
      } = input;
      if (amenityIds.length) {
        const found = await tx
          .select({ id: amenities.id })
          .from(amenities)
          .where(inArray(amenities.id, amenityIds))
          .for('key share');
        if (found.length !== amenityIds.length)
          throw new SpaceIssue(
            400,
            'Uma das comodidades deixou de estar disponível.',
          );
      }
      const currentImages = id
        ? await tx.select().from(spaceImages).where(eq(spaceImages.spaceId, id))
        : [];
      const currentById = new Map(
        currentImages.map((image) => [image.id, image]),
      );
      if (
        images.some(
          (image) => image.kind === 'stored' && !currentById.has(image.id),
        )
      )
        throw new SpaceIssue(404, 'Imagem não encontrada neste espaço.');

      const values = {
        name,
        description,
        category: category || null,
        address: address || null,
        city,
        state,
        capacity,
        priceCents,
        usageRules: usageRules || null,
        isActive,
        ...input.mapLocation,
      };
      if (id) {
        await tx.update(spaces).set(values).where(ownerSpace(owner, id));
        await tx.delete(spaceAmenities).where(eq(spaceAmenities.spaceId, id));
        await tx.delete(spaceImages).where(eq(spaceImages.spaceId, id));
      } else {
        const nameSlug =
          name
            .normalize('NFD')
            .replace(/\p{M}/gu, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 80) || 'espaco';
        const [created] = await tx
          .insert(spaces)
          .values({
            ...values,
            id: targetId,
            slug: nameSlug + '-' + targetId,
            ownerId: owner.id,
          })
          .onConflictDoNothing({ target: spaces.id })
          .returning({ id: spaces.id });
        if (!created) {
          const [prior] = await tx
            .select({ id: spaces.id })
            .from(spaces)
            .where(ownerSpace(owner, targetId));
          if (!prior)
            throw new SpaceIssue(
              409,
              'Não foi possível confirmar este cadastro.',
            );
          return { id: prior.id, removed: [] };
        }
      }

      if (amenityIds.length)
        await tx
          .insert(spaceAmenities)
          .values(
            amenityIds.map((amenityId) => ({ spaceId: targetId, amenityId })),
          );
      const rows: (typeof spaceImages.$inferInsert)[] = [];
      for (const [position, image] of images.entries()) {
        if (image.kind === 'stored') {
          const existing = currentById.get(image.id)!;
          currentById.delete(image.id);
          rows.push({ ...existing, altText: image.altText, position });
        } else {
          const reference = await storage.put(uploads.get(image.id)!);
          newReferences.push(reference);
          rows.push({
            spaceId: targetId,
            url: reference,
            altText: image.altText,
            position,
          });
        }
      }
      if (rows.length) await tx.insert(spaceImages).values(rows);
      const removed = Array.from(currentById.values(), ({ url }) => url);
      awaitingCommit = true;
      return { id: targetId, removed };
    });
    await removeFiles(storage, result.removed);
    return result.id;
  } catch (error) {
    // Se o commit for indeterminado, preservar arquivos evita quebrar registros que possam ter persistido.
    if (!awaitingCommit) await removeFiles(storage, newReferences);
    throw error;
  }
}
