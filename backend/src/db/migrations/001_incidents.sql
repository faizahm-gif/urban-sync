-- Reports from the Report page (AGENTS.md sections 6 and 7).
-- Locations are PostGIS geography points in WGS84: longitude first, as GeoJSON.

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE incidents (
  incident_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Short code shown to the reporter, such as WR-3F9K2A.
  report_code      text NOT NULL UNIQUE,
  -- ReportSource: app, chat or voice. Only app reports exist so far.
  report_source    text NOT NULL DEFAULT 'app' CHECK (report_source IN ('app', 'chat', 'voice')),
  category         text NOT NULL CHECK (category IN (
                     'construction', 'household', 'plastic', 'eWaste',
                     'industrial', 'biomedical', 'roadsideDumping', 'other')),
  description      text NOT NULL CHECK (char_length(description) BETWEEN 10 AND 1000),
  -- Null for voice reports until staff place a pin (AGENTS.md section 4).
  location         geography(Point, 4326),
  location_source  text CHECK (location_source IN ('deviceGps', 'manualPin')),
  accuracy_metres  double precision CHECK (accuracy_metres IS NULL OR accuracy_metres >= 0),
  address          text,
  -- File names only for now: photo bytes are not uploaded yet (media storage comes later).
  photo_names      text[] NOT NULL DEFAULT '{}' CHECK (cardinality(photo_names) <= 4),
  status           text NOT NULL DEFAULT 'submitted' CHECK (status IN (
                     'submitted', 'triaged', 'underReview', 'assigned', 'actionInProgress',
                     'resolved', 'rejected', 'duplicate', 'closed')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK ((location IS NULL) = (location_source IS NULL))
);

CREATE INDEX incidents_location_gist ON incidents USING GIST (location);
CREATE INDEX incidents_created_at_idx ON incidents (created_at DESC);
