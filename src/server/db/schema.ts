import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true });

const timestamps = () => ({
  createdAt: instant('created_at').notNull().defaultNow(),
  updatedAt: instant('updated_at').notNull().defaultNow(),
});

export const reservationStatus = pgEnum('reservation_status', [
  'pending',
  'confirmed',
  'rejected',
  'cancelled',
  'completed',
]);

export const paymentMethod = pgEnum('payment_method', [
  'pix',
  'bank_transfer',
  'cash',
  'card',
  'other',
]);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    archivedAt: instant('archived_at'),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('users_email_lower_uidx').on(sql`lower(${table.email})`),
  ],
);

export const spaces = pgTable(
  'spaces',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    description: text('description').notNull(),
    capacity: integer('capacity').notNull(),
    priceCents: integer('price_cents').notNull(),
    timeZone: text('time_zone').notNull().default('America/Sao_Paulo'),
    isActive: boolean('is_active').notNull().default(true),
    ...timestamps(),
  },
  (table) => [
    index('spaces_owner_idx').on(table.ownerId),
    check('spaces_capacity_positive', sql`${table.capacity} > 0`),
    check('spaces_price_nonnegative', sql`${table.priceCents} >= 0`),
  ],
);

export const spaceImages = pgTable(
  'space_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'restrict' }),
    url: text('url').notNull(),
    altText: text('alt_text').notNull(),
    position: integer('position').notNull(),
    ...timestamps(),
  },
  (table) => [
    unique('space_images_space_position_unique').on(
      table.spaceId,
      table.position,
    ),
    check('space_images_position_nonnegative', sql`${table.position} >= 0`),
  ],
);

export const amenities = pgTable('amenities', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  ...timestamps(),
});

export const spaceAmenities = pgTable(
  'space_amenities',
  {
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'restrict' }),
    amenityId: uuid('amenity_id')
      .notNull()
      .references(() => amenities.id, { onDelete: 'restrict' }),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.spaceId, table.amenityId] }),
    index('space_amenities_amenity_idx').on(table.amenityId),
  ],
);

export const reservations = pgTable(
  'reservations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'restrict' }),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email').notNull(),
    customerPhone: text('customer_phone'),
    notes: text('notes'),
    startsAt: instant('starts_at').notNull(),
    endsAt: instant('ends_at').notNull(),
    status: reservationStatus('status').notNull().default('pending'),
    priceCents: integer('price_cents').notNull(),
    ...timestamps(),
  },
  (table) => [
    index('reservations_space_status_start_idx').on(
      table.spaceId,
      table.status,
      table.startsAt,
    ),
    check(
      'reservations_ordered_period',
      sql`isfinite(${table.startsAt}) and isfinite(${table.endsAt}) and ${table.startsAt} < ${table.endsAt}`,
    ),
    check('reservations_price_nonnegative', sql`${table.priceCents} >= 0`),
  ],
);

// A restrição GiST e os gatilhos de sincronização estão na migration SQL.
export const occupancies = pgTable(
  'occupancies',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    spaceId: uuid('space_id')
      .notNull()
      .references(() => spaces.id, { onDelete: 'restrict' }),
    reservationId: uuid('reservation_id')
      .unique()
      .references(() => reservations.id, { onDelete: 'restrict' }),
    startsAt: instant('starts_at').notNull(),
    endsAt: instant('ends_at').notNull(),
    reason: text('reason'),
    releasedAt: instant('released_at'),
    ...timestamps(),
  },
  (table) => [
    index('occupancies_space_start_idx').on(table.spaceId, table.startsAt),
    check(
      'occupancies_ordered_period',
      sql`isfinite(${table.startsAt}) and isfinite(${table.endsAt}) and ${table.startsAt} < ${table.endsAt}`,
    ),
    check(
      'occupancies_source_consistency',
      sql`
      (${table.reservationId} is null and nullif(btrim(${table.reason}), '') is not null)
      or (${table.reservationId} is not null and ${table.reason} is null and ${table.releasedAt} is null)
    `,
    ),
  ],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    reservationId: uuid('reservation_id')
      .notNull()
      .references(() => reservations.id, { onDelete: 'restrict' }),
    amountCents: integer('amount_cents').notNull(),
    method: paymentMethod('method').notNull(),
    paidAt: instant('paid_at').notNull(),
    reference: text('reference'),
    ...timestamps(),
  },
  (table) => [
    index('payments_reservation_paid_idx').on(
      table.reservationId,
      table.paidAt,
    ),
    check('payments_amount_positive', sql`${table.amountCents} > 0`),
  ],
);

export const reservationStatusHistory = pgTable(
  'reservation_status_history',
  {
    id: integer('id').generatedAlwaysAsIdentity().primaryKey(),
    reservationId: uuid('reservation_id')
      .notNull()
      .references(() => reservations.id, { onDelete: 'restrict' }),
    previousStatus: reservationStatus('previous_status'),
    status: reservationStatus('status').notNull(),
    createdAt: instant('created_at').notNull().defaultNow(),
  },
  (table) => [
    index('reservation_status_history_reservation_idx').on(
      table.reservationId,
      table.id,
    ),
  ],
);
