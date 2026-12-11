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
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    archivedAt: instant('archived_at'),
    ...timestamps(),
  },
  (table) => [
    uniqueIndex('users_email_lower_uidx').on(sql`lower(${table.email})`),
  ],
);

export const authSessions = pgTable(
  'auth_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    token: text('token').notNull().unique(),
    expiresAt: instant('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    ...timestamps(),
  },
  (table) => [
    index('auth_sessions_user_idx').on(table.userId),
    index('auth_sessions_expiry_idx').on(table.expiresAt),
  ],
);

export const authAccounts = pgTable(
  'auth_accounts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    providerId: text('provider_id').notNull(),
    accountId: text('account_id').notNull(),
    password: text('password'),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: instant('access_token_expires_at'),
    refreshTokenExpiresAt: instant('refresh_token_expires_at'),
    scope: text('scope'),
    ...timestamps(),
  },
  (table) => [
    unique('auth_accounts_provider_account_unique').on(
      table.providerId,
      table.accountId,
    ),
    index('auth_accounts_user_idx').on(table.userId),
  ],
);

export const authVerifications = pgTable(
  'auth_verifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: instant('expires_at').notNull(),
    ...timestamps(),
  },
  (table) => [index('auth_verifications_identifier_idx').on(table.identifier)],
);

export const authLoginAttempts = pgTable(
  'auth_login_attempts',
  {
    key: text('key').primaryKey(),
    count: integer('count').notNull(),
    expiresAt: instant('expires_at').notNull(),
  },
  (table) => [index('auth_login_attempts_expiry_idx').on(table.expiresAt)],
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
    category: text('category'),
    address: text('address'),
    city: text('city'),
    state: text('state'),
    usageRules: text('usage_rules'),
    publicLatitude: integer('public_latitude_tenths'),
    publicLongitude: integer('public_longitude_tenths'),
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
    check(
      'spaces_public_point_valid',
      sql`(${table.publicLatitude} IS NULL AND ${table.publicLongitude} IS NULL) OR (${table.publicLatitude} IS NOT NULL AND ${table.publicLongitude} IS NOT NULL AND ${table.publicLatitude} BETWEEN -900 AND 900 AND ${table.publicLongitude} BETWEEN -1800 AND 1800)`,
    ),
    index('spaces_public_area_idx')
      .on(table.state, table.city)
      .where(sql`${table.isActive}`),
    index('spaces_public_price_idx')
      .on(table.priceCents, table.slug)
      .where(sql`${table.isActive}`),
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
    guestCount: integer('guest_count'),
    eventType: text('event_type'),
    dailyPriceCents: integer('daily_price_cents'),
    bookedDays: integer('booked_days'),
    submissionKey: uuid('submission_key').unique(),
    submissionDigest: text('submission_digest'),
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
    check('reservations_guest_count_positive', sql`${table.guestCount} > 0`),
    check(
      'reservations_quote_valid',
      sql`
      (${table.bookedDays} is null and ${table.dailyPriceCents} is null) or
      (${table.bookedDays} is not null and ${table.dailyPriceCents} is not null and
      ${table.bookedDays} between 1 and 30 and ${table.dailyPriceCents} >= 0 and
      ${table.bookedDays}::bigint * ${table.dailyPriceCents} = ${table.priceCents})
    `,
    ),
    check(
      'reservations_submission_pair',
      sql`(${table.submissionKey} is null) = (${table.submissionDigest} is null)`,
    ),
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
    notes: text('notes'),
    recordedBy: uuid('recorded_by').references(() => users.id, {
      onDelete: 'restrict',
    }),
    reversedAt: instant('reversed_at'),
    reversedBy: uuid('reversed_by').references(() => users.id, {
      onDelete: 'restrict',
    }),
    reversalReason: text('reversal_reason'),
    reversalKey: uuid('reversal_key').unique(),
    ...timestamps(),
  },
  (table) => [
    index('payments_reservation_paid_idx').on(
      table.reservationId,
      table.paidAt,
    ),
    check('payments_amount_positive', sql`${table.amountCents} > 0`),
    check(
      'payments_reversal_complete',
      sql`
      (${table.reversedAt} is null and ${table.reversedBy} is null and ${table.reversalReason} is null and ${table.reversalKey} is null)
      or (${table.reversedAt} is not null and ${table.reversedBy} is not null and ${table.reversalReason} is not null and
          nullif(btrim(${table.reversalReason}), '') is not null and ${table.reversalKey} is not null)
    `,
    ),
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
