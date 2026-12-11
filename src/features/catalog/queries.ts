import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  inArray,
  isNotNull,
  like,
  lte,
  ne,
  not,
  notInArray,
  or,
  sql,
  type SQLWrapper,
} from 'drizzle-orm';
import type { Database } from '../../server/db/connection';
import {
  amenities,
  spaceAmenities,
  spaceImages,
  spaces,
} from '../../server/db/schema';
import { publicPoint } from '../spaces/map-location';
import { canShowSpaceImage } from '../spaces/storage';
import { demoOwnerIds } from './demo-owners';
import {
  catalogPageSize,
  categories,
  categoryFor,
  fold,
  literalPattern,
  publicPhotoUrl,
  type CatalogFilters,
} from './filters';

const published = eq(spaces.isActive, true);
const mapLimit = 36;
const seededOwner = inArray(spaces.ownerId, Object.values(demoOwnerIds));
const illustrativeImages = and(
  eq(spaceImages.spaceId, spaces.id),
  like(spaceImages.url, 'demo:%'),
);
const demonstration = sql<boolean>`(${seededOwner} or exists (select 1 from ${spaceImages} where ${illustrativeImages}))`;
const snapshot = {
  isolationLevel: 'repeatable read',
  accessMode: 'read only',
} as const;
const folded = (column: SQLWrapper) =>
  sql<string>`translate(lower(trim(${column})), 'áàãâäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc')`;
const categoryWhere = (id: CatalogFilters['category']) => {
  const category = categories.find((item) => item.id === id);
  return category
    ? inArray(folded(spaces.category), category.aliases)
    : undefined;
};

function predicates(filters: CatalogFilters) {
  const term = filters.term ? literalPattern(filters.term) : undefined;
  return and(
    published,
    term
      ? or(
          like(folded(spaces.name), term),
          like(
            folded(sql`concat_ws(' ', ${spaces.city}, ${spaces.state})`),
            term,
          ),
        )
      : undefined,
    filters.city ? eq(folded(spaces.city), fold(filters.city)) : undefined,
    filters.state ? eq(spaces.state, filters.state) : undefined,
    categoryWhere(filters.category),
    filters.guests !== undefined
      ? gte(spaces.capacity, filters.guests)
      : undefined,
    filters.min !== undefined ? gte(spaces.priceCents, filters.min) : undefined,
    filters.max !== undefined ? lte(spaces.priceCents, filters.max) : undefined,
    filters.amenitySlugs.length
      ? sql`(
      select count(*) from ${spaceAmenities} join ${amenities} on ${spaceAmenities.amenityId} = ${amenities.id}
      where ${spaceAmenities.spaceId} = ${spaces.id} and ${inArray(amenities.slug, filters.amenitySlugs)}
    ) = ${filters.amenitySlugs.length}`
      : undefined,
  );
}

const summary = {
  slug: spaces.slug,
  name: spaces.name,
  category: spaces.category,
  city: spaces.city,
  state: spaces.state,
  capacity: spaces.capacity,
  priceCents: spaces.priceCents,
  latitude: spaces.publicLatitude,
  longitude: spaces.publicLongitude,
  demonstration,
};
const photoColumns = {
  imageId: spaceImages.id,
  reference: spaceImages.url,
  alt: spaceImages.altText,
};
const coverJoin = and(
  eq(spaceImages.spaceId, spaces.id),
  eq(
    spaceImages.position,
    sql`(select min(cover.position) from space_images cover where cover.space_id = ${spaces.id})`,
  ),
);

type PhotoRow = {
  imageId: string | null;
  reference: string | null;
  alt: string | null;
};
function photo(slug: string, row: PhotoRow) {
  return row.reference && row.imageId && canShowSpaceImage(row.reference)
    ? {
        url: publicPhotoUrl(slug, row.imageId),
        alt: row.alt ?? '',
        illustrative: row.reference.startsWith('demo:'),
      }
    : null;
}

type SummaryRow = {
  slug: string;
  latitude: number | null;
  longitude: number | null;
  category: string | null;
};
function summarize<T extends SummaryRow & PhotoRow>({
  latitude,
  longitude,
  category,
  imageId,
  reference,
  alt,
  ...space
}: T) {
  return {
    ...space,
    category: category ? (categoryFor(category)?.label ?? category) : null,
    point: publicPoint(latitude, longitude),
    photo: photo(space.slug, { imageId, reference, alt }),
  };
}

export async function browseCatalog(db: Database, filters: CatalogFilters) {
  const where = predicates(filters);
  const order =
    filters.sort === 'menor-preco'
      ? asc(spaces.priceCents)
      : filters.sort === 'maior-preco'
        ? desc(spaces.priceCents)
        : asc(folded(spaces.name));
  return db.transaction(async (tx) => {
    const [{ total }] = await tx
      .select({ total: count() })
      .from(spaces)
      .where(where);
    const totalPages = Math.max(1, Math.ceil(total / catalogPageSize));
    const page = Math.min(totalPages, filters.page);
    const rows = await tx
      .select({ ...summary, ...photoColumns })
      .from(spaces)
      .leftJoin(spaceImages, coverJoin)
      .where(where)
      .orderBy(order, asc(spaces.slug))
      .limit(catalogPageSize)
      .offset((page - 1) * catalogPageSize);
    const cards = rows.map(summarize);
    const pagePins =
      filters.view === 'mapa' ? cards.filter(({ point }) => point) : [];
    const extraPins =
      filters.view === 'mapa'
        ? await tx
            .select({ ...summary, ...photoColumns })
            .from(spaces)
            .leftJoin(spaceImages, coverJoin)
            .where(
              and(
                where,
                isNotNull(spaces.publicLatitude),
                isNotNull(spaces.publicLongitude),
                notInArray(
                  spaces.slug,
                  pagePins.map(({ slug }) => slug),
                ),
              ),
            )
            .orderBy(order, asc(spaces.slug))
            .limit(mapLimit - pagePins.length + 1)
        : [];
    const mapSpaces = [...pagePins, ...extraPins.map(summarize)];
    return {
      rows: cards,
      total,
      totalPages,
      page,
      mapSpaces: mapSpaces.slice(0, mapLimit),
      mapLimited: mapSpaces.length > mapLimit,
    };
  }, snapshot);
}

export type PublicCard = Awaited<
  ReturnType<typeof browseCatalog>
>['rows'][number];

export async function featuredSpaces(db: Database) {
  const rows = await db
    .select({ ...summary, ...photoColumns })
    .from(spaces)
    .leftJoin(spaceImages, coverJoin)
    .where(published)
    .orderBy(
      desc(isNotNull(spaceImages.id)),
      desc(spaces.createdAt),
      asc(spaces.slug),
    )
    .limit(3);
  return rows.map(summarize);
}

export async function similarSpaces(
  db: Database,
  space: Pick<PublicCard, 'slug' | 'category' | 'city' | 'state'>,
) {
  const category = space.category ? categoryFor(space.category) : undefined;
  const sameCategory = categoryWhere(category?.id);
  const sameCity = space.city
    ? and(
        eq(folded(spaces.city), fold(space.city)),
        space.state ? eq(spaces.state, space.state) : undefined,
      )
    : undefined;
  if (!sameCategory && !sameCity) return [];
  const rows = await db
    .select({ ...summary, ...photoColumns })
    .from(spaces)
    .leftJoin(spaceImages, coverJoin)
    .where(
      and(published, ne(spaces.slug, space.slug), or(sameCategory, sameCity)),
    )
    .orderBy(
      ...(sameCategory ? [desc(sql`coalesce(${sameCategory}, false)`)] : []),
      ...(sameCity ? [desc(sql`coalesce(${sameCity}, false)`)] : []),
      asc(folded(spaces.name)),
      asc(spaces.slug),
    )
    .limit(3);
  return rows.map(summarize);
}

export async function catalogFacets(db: Database, includeAmenities = true) {
  const [types, locations, features] = await Promise.all([
    db
      .selectDistinct({ value: spaces.category })
      .from(spaces)
      .where(and(published, isNotNull(spaces.category))),
    db
      .selectDistinct({ city: spaces.city, state: spaces.state })
      .from(spaces)
      .where(
        and(published, or(isNotNull(spaces.city), isNotNull(spaces.state))),
      )
      .orderBy(asc(spaces.city), asc(spaces.state))
      .limit(250),
    includeAmenities
      ? db
          .selectDistinct({ slug: amenities.slug, name: amenities.name })
          .from(amenities)
          .innerJoin(spaceAmenities, eq(spaceAmenities.amenityId, amenities.id))
          .innerJoin(spaces, eq(spaces.id, spaceAmenities.spaceId))
          .where(published)
          .orderBy(asc(amenities.name))
      : [],
  ]);
  const ids = new Set(
    types.flatMap(({ value }) => (value ? [categoryFor(value)?.id] : [])),
  );
  return {
    categories: categories
      .filter((type) => ids.has(type.id))
      .map(({ id, label }) => ({ id, label })),
    cities: [...new Set(locations.flatMap(({ city }) => (city ? [city] : [])))],
    states: [
      ...new Set(locations.flatMap(({ state }) => (state ? [state] : []))),
    ].sort(),
    amenities: features,
  };
}
export type CatalogFacets = Awaited<ReturnType<typeof catalogFacets>>;

export async function getPublicSpace(db: Database, slug: string) {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        ...summary,
        id: spaces.id,
        description: spaces.description,
        usageRules: spaces.usageRules,
        timeZone: spaces.timeZone,
      })
      .from(spaces)
      .where(and(published, eq(spaces.slug, slug)));
    if (!row) return null;
    const { id, category, latitude, longitude, ...space } = row;
    const images = await tx
      .select(photoColumns)
      .from(spaceImages)
      .where(eq(spaceImages.spaceId, id))
      .orderBy(asc(spaceImages.position));
    const features = await tx
      .select({ slug: amenities.slug, name: amenities.name })
      .from(amenities)
      .innerJoin(spaceAmenities, eq(amenities.id, spaceAmenities.amenityId))
      .where(eq(spaceAmenities.spaceId, id))
      .orderBy(asc(amenities.name));
    return {
      ...space,
      category: category ? (categoryFor(category)?.label ?? category) : null,
      point: publicPoint(latitude, longitude),
      amenities: features,
      photos: images.flatMap((image) => {
        const item = photo(slug, image);
        return item ? [item] : [];
      }),
    };
  }, snapshot);
}

export async function publicImageReference(
  db: Database,
  slug: string,
  id: string,
) {
  const [image] = await db
    .select({ reference: spaceImages.url })
    .from(spaceImages)
    .innerJoin(spaces, eq(spaceImages.spaceId, spaces.id))
    .where(and(published, eq(spaces.slug, slug), eq(spaceImages.id, id)));
  return image?.reference ?? null;
}

export function indexableSpaceSlugs(db: Database) {
  return db
    .select({ slug: spaces.slug })
    .from(spaces)
    .where(
      and(
        published,
        not(seededOwner),
        not(
          exists(
            db
              .select({ id: spaceImages.id })
              .from(spaceImages)
              .where(illustrativeImages),
          ),
        ),
      ),
    )
    .orderBy(asc(spaces.slug));
}
