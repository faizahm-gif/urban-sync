-- Who reported each incident, its status history, its photos in Supabase Storage, and the RLS policies.

ALTER TABLE incidents ADD COLUMN reporter_id uuid REFERENCES profiles (id) ON DELETE SET NULL;
-- Photos now live in the media table. Earlier rows held file names only, never the photos.
ALTER TABLE incidents DROP COLUMN photo_names;
CREATE INDEX incidents_reporter_idx ON incidents (reporter_id, created_at DESC);
CREATE INDEX incidents_status_idx ON incidents (status);
CREATE TRIGGER incidents_touch BEFORE UPDATE ON incidents FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();

-- Append-only (AGENTS.md section 11). `reason` is the remark the reporter sees.
CREATE TABLE incident_status_changes (
  status_change_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id       uuid NOT NULL REFERENCES incidents (incident_id) ON DELETE CASCADE,
  from_status       text NOT NULL,
  to_status         text NOT NULL,
  reason            text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 1000),
  changed_by_id     uuid NOT NULL REFERENCES profiles (id),
  created_at        timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX incident_status_changes_incident_idx ON incident_status_changes (incident_id, created_at);

CREATE TABLE media (
  media_id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id   uuid NOT NULL REFERENCES incidents (incident_id) ON DELETE CASCADE,
  owner_id      uuid NOT NULL REFERENCES profiles (id),
  -- <owner_id>/<incident_id>/<media_id>.<ext> inside the incident-photos bucket.
  storage_path  text NOT NULL UNIQUE,
  file_name     text NOT NULL CHECK (char_length(file_name) BETWEEN 1 AND 200),
  content_type  text NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes    integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 10485760),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX media_incident_idx ON media (incident_id);

REVOKE ALL ON incidents, incident_status_changes, media FROM anon, authenticated;
GRANT SELECT, INSERT ON incidents, incident_status_changes, media TO authenticated;
-- Staff change the status column and nothing else. Civilians cannot update reports at all (no policy allows them).
GRANT UPDATE (status) ON incidents TO authenticated;

ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE incident_status_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "incidents: read your own, staff read all" ON incidents FOR SELECT TO authenticated
  USING (reporter_id = (SELECT auth.uid()) OR app_private.can('incident.readAll'));
CREATE POLICY "incidents: report as yourself" ON incidents FOR INSERT TO authenticated
  WITH CHECK (reporter_id = (SELECT auth.uid()) AND status = 'submitted' AND app_private.can('incident.create'));
CREATE POLICY "incidents: triage roles change status" ON incidents FOR UPDATE TO authenticated
  USING (app_private.can('incident.changeStatus')) WITH CHECK (app_private.can('incident.changeStatus'));

-- History and photos are visible exactly when their incident is (the subquery runs under the incidents policy).
CREATE POLICY "status changes: follow the incident" ON incident_status_changes FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM incidents i WHERE i.incident_id = incident_status_changes.incident_id));
CREATE POLICY "status changes: triage roles, as themselves" ON incident_status_changes FOR INSERT TO authenticated
  WITH CHECK (changed_by_id = (SELECT auth.uid()) AND app_private.can('incident.changeStatus'));

CREATE POLICY "media: follow the incident" ON media FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM incidents i WHERE i.incident_id = media.incident_id));
CREATE POLICY "media: the reporter adds photos to their own report" ON media FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM incidents i WHERE i.incident_id = media.incident_id AND i.reporter_id = (SELECT auth.uid())));

-- Private bucket for report photos: 10 MB, JPEG, PNG or WebP (the same limits the form checks).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('incident-photos', 'incident-photos', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

-- The backend uploads with the service role after checking each file's signature, so there is no insert policy.
CREATE POLICY "incident photos: read your own, staff read all" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'incident-photos' AND (
    (storage.foldername(name))[1] = (SELECT auth.uid())::text OR app_private.can('incident.readAll')));
