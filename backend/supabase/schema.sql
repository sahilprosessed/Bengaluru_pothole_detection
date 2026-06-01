-- Bangalore Pothole Detection — Supabase schema
-- Run this in Supabase Dashboard → SQL Editor → New query → Run

-- ── Tables ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS wards (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  ward_number INTEGER NOT NULL UNIQUE,
  area_sq_km DOUBLE PRECISION DEFAULT 0,
  population INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  full_name VARCHAR(100) NOT NULL,
  hashed_password VARCHAR(200) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'engineer'
    CHECK (role IN ('admin', 'engineer')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roads (
  id SERIAL PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  ward_id INTEGER NOT NULL REFERENCES wards(id),
  length_km DOUBLE PRECISION DEFAULT 0,
  traffic_level INTEGER DEFAULT 5,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS damage_reports (
  id SERIAL PRIMARY KEY,
  ward_id INTEGER NOT NULL REFERENCES wards(id),
  road_id INTEGER REFERENCES roads(id),
  damage_type VARCHAR(20) NOT NULL CHECK (damage_type IN ('Pothole', 'Crack')),
  severity VARCHAR(20) NOT NULL CHECK (severity IN ('Low', 'Medium', 'High')),
  confidence_score DOUBLE PRECISION NOT NULL,
  bbox_x DOUBLE PRECISION NOT NULL,
  bbox_y DOUBLE PRECISION NOT NULL,
  bbox_width DOUBLE PRECISION NOT NULL,
  bbox_height DOUBLE PRECISION NOT NULL,
  area_pixels DOUBLE PRECISION DEFAULT 0,
  priority_score DOUBLE PRECISION DEFAULT 0,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  image_source VARCHAR(30) DEFAULT 'Mobile'
    CHECK (image_source IN ('Drone', 'Vehicle Mounted', 'Mobile')),
  original_image_path VARCHAR(500) NOT NULL,
  annotated_image_path VARCHAR(500),
  repair_status VARCHAR(20) DEFAULT 'Pending'
    CHECK (repair_status IN ('Pending', 'In Progress', 'Completed')),
  reporter_name VARCHAR(100),
  reporter_contact VARCHAR(50),
  notes TEXT,
  detected_at TIMESTAMPTZ DEFAULT NOW(),
  repaired_at TIMESTAMPTZ,
  created_by INTEGER REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_damage_reports_ward ON damage_reports(ward_id);
CREATE INDEX IF NOT EXISTS idx_damage_reports_severity ON damage_reports(severity);
CREATE INDEX IF NOT EXISTS idx_damage_reports_status ON damage_reports(repair_status);
CREATE INDEX IF NOT EXISTS idx_damage_reports_priority ON damage_reports(priority_score DESC);

-- ── Seed: Bangalore wards ───────────────────────────────────────────────────

INSERT INTO wards (name, ward_number, area_sq_km, population) VALUES
  ('Indiranagar', 1, 4.2, 95000),
  ('Koramangala', 2, 3.8, 88000),
  ('Jayanagar', 3, 3.5, 82000),
  ('Malleshwaram', 4, 3.1, 76000),
  ('Whitefield', 5, 5.6, 110000),
  ('Electronic City', 6, 4.9, 98000),
  ('Hebbal', 7, 4.4, 87000),
  ('BTM Layout', 8, 3.3, 79000),
  ('Yelahanka', 9, 5.1, 92000),
  ('MG Road', 10, 2.8, 68000)
ON CONFLICT (name) DO NOTHING;

-- ── Seed: Bangalore roads ───────────────────────────────────────────────────

INSERT INTO roads (name, ward_id, length_km, traffic_level, latitude, longitude) VALUES
  ('Outer Ring Road', 5, 12.5, 9, 12.9698, 77.7500),
  ('MG Road', 10, 3.2, 9, 12.9750, 77.6063),
  ('Indiranagar 100ft Road', 1, 2.8, 8, 12.9784, 77.6408),
  ('Koramangala 80ft Road', 2, 3.5, 8, 12.9279, 77.6271),
  ('Jayanagar 4th Block', 3, 2.1, 7, 12.9308, 77.5838),
  ('Sampige Road', 4, 1.9, 7, 13.0035, 77.5640),
  ('Hosur Road', 6, 8.4, 9, 12.8456, 77.6603),
  ('Bellary Road', 7, 6.2, 8, 13.0358, 77.5970),
  ('Bannerghatta Road', 8, 5.5, 8, 12.9166, 77.6101),
  ('Doddaballapur Road', 9, 7.1, 7, 13.1007, 77.5963);

-- If tables already exist, add reporter columns:
-- ALTER TABLE damage_reports ADD COLUMN IF NOT EXISTS reporter_name VARCHAR(100);
-- ALTER TABLE damage_reports ADD COLUMN IF NOT EXISTS reporter_contact VARCHAR(50);

-- Note: admin/engineer users are created automatically on first backend startup.
