-- ============================================================
-- AquaMarket — Full Schema Init
-- Run this in Supabase SQL Editor or via: supabase db push
-- ============================================================

-- ─── Extensions ──────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- ─── Enums ───────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE user_role      AS ENUM ('buyer', 'vendor', 'admin');
  EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE price_unit     AS ENUM ('per_fish', 'per_pair', 'per_lot');
  EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE listing_status AS ENUM ('active', 'expired', 'deleted');
  EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE call_status    AS ENUM ('initiated', 'answered', 'missed', 'failed');
  EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE call_provider  AS ENUM ('webrtc', 'twilio');
  EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ─── users ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       VARCHAR(20) UNIQUE NOT NULL,
  name        VARCHAR(100),
  email       VARCHAR(255) UNIQUE,
  role        user_role   NOT NULL DEFAULT 'buyer',
  avatar_url  TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_active TIMESTAMPTZ
);

-- ─── vendor_profiles ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vendor_profiles (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  shop_name       VARCHAR(150) NOT NULL,
  description     TEXT,
  profile_pic_url TEXT,
  phone           VARCHAR(20) NOT NULL,
  whatsapp        VARCHAR(20),
  is_verified     BOOLEAN     NOT NULL DEFAULT FALSE,
  avg_rating      NUMERIC(3,2) NOT NULL DEFAULT 0.00,
  total_reviews   INTEGER     NOT NULL DEFAULT 0,
  is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── vendor_locations ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vendor_locations (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id    UUID        NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  address_text TEXT,
  city         VARCHAR(100),
  state        VARCHAR(100),
  country      VARCHAR(100) NOT NULL DEFAULT 'India',
  lat          NUMERIC(10,7) NOT NULL,
  lng          NUMERIC(10,7) NOT NULL,
  geom         GEOMETRY(POINT, 4326),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Spatial index for radius queries
CREATE INDEX IF NOT EXISTS idx_vendor_locations_geom
  ON vendor_locations USING GIST(geom);

-- Auto-compute geom from lat/lng on insert/update
CREATE OR REPLACE FUNCTION sync_vendor_geom()
RETURNS TRIGGER AS $$
BEGIN
  NEW.geom = ST_SetSRID(ST_MakePoint(NEW.lng::float, NEW.lat::float), 4326);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_vendor_geom ON vendor_locations;
CREATE TRIGGER trg_sync_vendor_geom
  BEFORE INSERT OR UPDATE OF lat, lng ON vendor_locations
  FOR EACH ROW EXECUTE FUNCTION sync_vendor_geom();

-- ─── fish_categories ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fish_categories (
  id       SERIAL      PRIMARY KEY,
  slug     VARCHAR(50) UNIQUE NOT NULL,
  label    VARCHAR(100) NOT NULL,
  icon_url TEXT
);

INSERT INTO fish_categories (slug, label) VALUES
  ('aquarium', 'Aquarium Fish'),
  ('sea',      'Sea Fish'),
  ('river',    'River Fish')
ON CONFLICT (slug) DO NOTHING;

-- ─── fish_taxonomy ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fish_taxonomy (
  id              SERIAL       PRIMARY KEY,
  common_name     VARCHAR(150) NOT NULL,
  scientific_name VARCHAR(200),
  category_id     INTEGER      REFERENCES fish_categories(id),
  tags            TEXT[]
);

-- ─── listings ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS listings (
  id           UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id    UUID           NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  category_id  INTEGER        NOT NULL REFERENCES fish_categories(id),
  fish_name    VARCHAR(150)   NOT NULL,
  taxonomy_id  INTEGER        REFERENCES fish_taxonomy(id),
  description  VARCHAR(280),
  price        NUMERIC(10,2)  NOT NULL,
  price_unit   price_unit     NOT NULL,
  availability INTEGER        NOT NULL DEFAULT 1,
  photos       TEXT[]         NOT NULL,
  status       listing_status NOT NULL DEFAULT 'active',
  view_count   INTEGER        NOT NULL DEFAULT 0,
  expires_at   TIMESTAMPTZ    NOT NULL,
  created_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  deleted_at   TIMESTAMPTZ
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_listings_vendor
  ON listings(vendor_id);

CREATE INDEX IF NOT EXISTS idx_listings_category
  ON listings(category_id);

CREATE INDEX IF NOT EXISTS idx_listings_status
  ON listings(status);

CREATE INDEX IF NOT EXISTS idx_listings_expiry_active
  ON listings(expires_at)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_listings_category_active
  ON listings(category_id, expires_at)
  WHERE status = 'active';

-- Full-text search on fish names
CREATE INDEX IF NOT EXISTS idx_listings_fish_fts
  ON listings USING GIN(to_tsvector('english', fish_name));

-- ─── reviews ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id    UUID         NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  reviewer_id  UUID         REFERENCES users(id) ON DELETE SET NULL,
  rating       SMALLINT     NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body         VARCHAR(500),
  vendor_reply VARCHAR(500),
  is_visible   BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- Auto-update vendor avg_rating when a review is inserted/deleted
CREATE OR REPLACE FUNCTION refresh_vendor_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE vendor_profiles
  SET
    avg_rating    = (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id) AND is_visible = TRUE),
    total_reviews = (SELECT COUNT(*) FROM reviews WHERE vendor_id = COALESCE(NEW.vendor_id, OLD.vendor_id) AND is_visible = TRUE)
  WHERE id = COALESCE(NEW.vendor_id, OLD.vendor_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_refresh_vendor_rating ON reviews;
CREATE TRIGGER trg_refresh_vendor_rating
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION refresh_vendor_rating();

-- ─── calls ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS calls (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  caller_id       UUID          REFERENCES users(id),
  vendor_id       UUID          REFERENCES vendor_profiles(id),
  listing_id      UUID          REFERENCES listings(id),
  provider        call_provider NOT NULL,
  twilio_call_sid VARCHAR(100),
  duration_secs   INTEGER,
  status          call_status   NOT NULL,
  initiated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  ended_at        TIMESTAMPTZ
);

-- ─── notifications ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       VARCHAR(50) NOT NULL,
  payload    JSONB,
  is_read    BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id, created_at DESC)
  WHERE is_read = FALSE;

-- ─── saved_vendors ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS saved_vendors (
  user_id   UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vendor_id UUID        NOT NULL REFERENCES vendor_profiles(id) ON DELETE CASCADE,
  saved_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, vendor_id)
);

-- ─── Row Level Security (Supabase) ───────────────────────────────────────────
-- Enable RLS on all tables; backend service role bypasses these.
-- Public reads on listings/vendors; writes only via authenticated service role.

ALTER TABLE users             ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_locations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings          ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews           ENABLE ROW LEVEL SECURITY;
ALTER TABLE calls             ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications     ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_vendors     ENABLE ROW LEVEL SECURITY;

-- Allow public (anonymous) read on active listings and vendor profiles
CREATE POLICY "public can read active listings"
  ON listings FOR SELECT
  USING (status = 'active');

CREATE POLICY "public can read vendor profiles"
  ON vendor_profiles FOR SELECT
  USING (is_active = TRUE);

CREATE POLICY "public can read vendor locations"
  ON vendor_locations FOR SELECT
  USING (TRUE);

CREATE POLICY "public can read fish categories"
  ON fish_categories FOR SELECT
  USING (TRUE);

ALTER TABLE fish_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public can read reviews"
  ON reviews FOR SELECT
  USING (is_visible = TRUE);
