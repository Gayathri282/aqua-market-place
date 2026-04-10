import {
  pgTable, uuid, varchar, text, boolean, integer, smallint,
  decimal, timestamp, pgEnum, index, primaryKey, serial,
} from 'drizzle-orm/pg-core';

export const userRoleEnum     = pgEnum('user_role',     ['buyer', 'vendor', 'admin']);
export const priceUnitEnum    = pgEnum('price_unit',    ['per_fish', 'per_pair', 'per_lot']);
export const listingStatusEnum= pgEnum('listing_status',['active', 'expired', 'deleted']);
export const callStatusEnum   = pgEnum('call_status',   ['initiated', 'answered', 'missed', 'failed']);
export const callProviderEnum = pgEnum('call_provider', ['webrtc', 'twilio']);

export const users = pgTable('users', {
  id:         uuid('id').primaryKey().defaultRandom(),
  phone:      varchar('phone', { length: 20 }).unique().notNull(),
  name:       varchar('name', { length: 100 }),
  email:      varchar('email', { length: 255 }).unique(),
  role:       userRoleEnum('role').default('buyer').notNull(),
  avatarUrl:  text('avatar_url'),
  createdAt:  timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  lastActive: timestamp('last_active', { withTimezone: true }),
});

export const vendorProfiles = pgTable('vendor_profiles', {
  id:            uuid('id').primaryKey().defaultRandom(),
  userId:        uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  shopName:      varchar('shop_name', { length: 150 }).notNull(),
  description:   text('description'),
  profilePicUrl: text('profile_pic_url'),
  phone:         varchar('phone', { length: 20 }).notNull(),
  whatsapp:      varchar('whatsapp', { length: 20 }),
  isVerified:    boolean('is_verified').default(false).notNull(),
  avgRating:     decimal('avg_rating', { precision: 3, scale: 2 }).default('0.00').notNull(),
  totalReviews:  integer('total_reviews').default(0).notNull(),
  isActive:      boolean('is_active').default(true).notNull(),
  createdAt:     timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// geom column added via migration (PostGIS)
export const vendorLocations = pgTable('vendor_locations', {
  id:          uuid('id').primaryKey().defaultRandom(),
  vendorId:    uuid('vendor_id').references(() => vendorProfiles.id, { onDelete: 'cascade' }).notNull(),
  addressText: text('address_text'),
  city:        varchar('city', { length: 100 }),
  state:       varchar('state', { length: 100 }),
  country:     varchar('country', { length: 100 }).default('India').notNull(),
  lat:         decimal('lat', { precision: 10, scale: 7 }).notNull(),
  lng:         decimal('lng', { precision: 10, scale: 7 }).notNull(),
  updatedAt:   timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const fishCategories = pgTable('fish_categories', {
  id:      serial('id').primaryKey(),
  slug:    varchar('slug', { length: 50 }).unique().notNull(),
  label:   varchar('label', { length: 100 }).notNull(),
  iconUrl: text('icon_url'),
});

export const fishTaxonomy = pgTable('fish_taxonomy', {
  id:             serial('id').primaryKey(),
  commonName:     varchar('common_name', { length: 150 }).notNull(),
  scientificName: varchar('scientific_name', { length: 200 }),
  categoryId:     integer('category_id').references(() => fishCategories.id),
});

export const listings = pgTable(
  'listings',
  {
    id:           uuid('id').primaryKey().defaultRandom(),
    vendorId:     uuid('vendor_id').references(() => vendorProfiles.id, { onDelete: 'cascade' }).notNull(),
    categoryId:   integer('category_id').references(() => fishCategories.id).notNull(),
    fishName:     varchar('fish_name', { length: 150 }).notNull(),
    taxonomyId:   integer('taxonomy_id').references(() => fishTaxonomy.id),
    description:  varchar('description', { length: 280 }),
    price:        decimal('price', { precision: 10, scale: 2 }).notNull(),
    priceUnit:    priceUnitEnum('price_unit').notNull(),
    availability: integer('availability').default(1).notNull(),
    photos:       text('photos').array().notNull(),
    status:       listingStatusEnum('status').default('active').notNull(),
    viewCount:    integer('view_count').default(0).notNull(),
    expiresAt:    timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt:    timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    deletedAt:    timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => ({
    vendorIdx:    index('idx_listings_vendor').on(t.vendorId),
    categoryIdx:  index('idx_listings_category').on(t.categoryId),
    statusIdx:    index('idx_listings_status').on(t.status),
    expiryIdx:    index('idx_listings_expiry_active').on(t.expiresAt),
  })
);

export const reviews = pgTable('reviews', {
  id:          uuid('id').primaryKey().defaultRandom(),
  vendorId:    uuid('vendor_id').references(() => vendorProfiles.id, { onDelete: 'cascade' }).notNull(),
  reviewerId:  uuid('reviewer_id').references(() => users.id, { onDelete: 'set null' }),
  rating:      smallint('rating').notNull(),
  body:        varchar('body', { length: 500 }),
  vendorReply: varchar('vendor_reply', { length: 500 }),
  isVisible:   boolean('is_visible').default(true).notNull(),
  createdAt:   timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const calls = pgTable('calls', {
  id:            uuid('id').primaryKey().defaultRandom(),
  callerId:      uuid('caller_id').references(() => users.id),
  vendorId:      uuid('vendor_id').references(() => vendorProfiles.id),
  listingId:     uuid('listing_id').references(() => listings.id),
  provider:      callProviderEnum('provider').notNull(),
  twilioCallSid: varchar('twilio_call_sid', { length: 100 }),
  durationSecs:  integer('duration_secs'),
  status:        callStatusEnum('status').notNull(),
  initiatedAt:   timestamp('initiated_at', { withTimezone: true }).defaultNow().notNull(),
  endedAt:       timestamp('ended_at', { withTimezone: true }),
});

export const notifications = pgTable('notifications', {
  id:        uuid('id').primaryKey().defaultRandom(),
  userId:    uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  type:      varchar('type', { length: 50 }).notNull(),
  payload:   text('payload'),
  isRead:    boolean('is_read').default(false).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const savedVendors = pgTable(
  'saved_vendors',
  {
    userId:   uuid('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
    vendorId: uuid('vendor_id').references(() => vendorProfiles.id, { onDelete: 'cascade' }).notNull(),
    savedAt:  timestamp('saved_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => ({ pk: primaryKey({ columns: [t.userId, t.vendorId] }) })
);
