-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Add geometry column to vendor_locations
ALTER TABLE vendor_locations
  ADD COLUMN IF NOT EXISTS geom GEOMETRY(POINT, 4326);

-- Populate geom from existing lat/lng rows
UPDATE vendor_locations
  SET geom = ST_SetSRID(ST_MakePoint(lng::float, lat::float), 4326)
  WHERE geom IS NULL;

-- Spatial index
CREATE INDEX IF NOT EXISTS idx_vendor_locations_geom
  ON vendor_locations USING GIST(geom);

ALTER TABLE vendor_locations ALTER COLUMN geom SET NOT NULL;

-- Trigger: keep geom in sync when lat/lng is updated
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

-- Full-text search index on fish names
CREATE INDEX IF NOT EXISTS idx_listings_fish_fts
  ON listings USING GIN(to_tsvector('english', fish_name));

-- Covering index for active listings per category
CREATE INDEX IF NOT EXISTS idx_listings_category_active
  ON listings(category_id, expires_at) WHERE status = 'active';

-- Seed fish categories
INSERT INTO fish_categories (slug, label) VALUES
  ('aquarium', 'Aquarium Fish'),
  ('sea',      'Sea Fish'),
  ('river',    'River Fish')
ON CONFLICT (slug) DO NOTHING;
