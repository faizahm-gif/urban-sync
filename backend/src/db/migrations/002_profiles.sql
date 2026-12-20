-- Profiles for Supabase Auth users, the audit log, and the permission helper that RLS policies use.
-- Passwords live only in auth.users, managed by Supabase Auth.

CREATE SCHEMA IF NOT EXISTS app_private;
-- Not exposed through the Data API. Policies call its functions, so signed-in users need USAGE.
REVOKE ALL ON SCHEMA app_private FROM PUBLIC;
GRANT USAGE ON SCHEMA app_private TO authenticated;

CREATE FUNCTION app_private.touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

CREATE TABLE profiles (
  id             uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email          text NOT NULL UNIQUE,
  full_name      text NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 80),
  -- Ten digits, no prefix, as signup-rules.ts normalises it.
  phone_number   text NOT NULL CHECK (phone_number ~ '^[6-9][0-9]{9}$'),
  language_code  text NOT NULL DEFAULT 'en-IN' CHECK (language_code IN ('en-IN', 'hi-IN', 'te-IN')),
  area           text NOT NULL DEFAULT '',
  employee_id    text NOT NULL DEFAULT '',
  organisation   text NOT NULL DEFAULT '',
  account_type   text NOT NULL CHECK (account_type IN ('civilian', 'ghmc', 'partner')),
  role           text NOT NULL,
  -- User management only. Set by `npm run make-admin` or another admin, never by the user.
  is_admin       boolean NOT NULL DEFAULT false,
  status         text NOT NULL CHECK (status IN ('active', 'pendingApproval', 'rejected')),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  -- Same pairs as roleAccountType in backend/src/account/roles.ts. A test keeps the two in step.
  CHECK ((account_type, role) IN (
    ('civilian', 'resident'),
    ('ghmc', 'sanitaryInspector'), ('ghmc', 'coordinator'), ('ghmc', 'siteManager'),
    ('ghmc', 'fieldOperator'), ('ghmc', 'analyst'),
    ('partner', 'contractor'), ('partner', 'recycler'))),
  CHECK (NOT is_admin OR account_type = 'ghmc')
);

CREATE INDEX profiles_pending_idx ON profiles (created_at DESC) WHERE status = 'pendingApproval';
CREATE TRIGGER profiles_touch BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();

-- Append-only record of sensitive changes (AGENTS.md section 7). Written by the backend only.
CREATE TABLE audit_logs (
  audit_log_id  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id      text NOT NULL,   -- a profile id, or "script:make-admin"
  action        text NOT NULL,
  target_id     text NOT NULL,
  before        jsonb,
  after         jsonb,
  reason        text NOT NULL DEFAULT '',
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- What the signed-in user may do. Mirrors `can` in roles.ts for the actions RLS needs; a test keeps them in step.
-- SECURITY DEFINER so it can read profiles without recursing into the profiles policies.
CREATE FUNCTION app_private.can(action text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce((
    SELECT CASE action
      WHEN 'incident.create'       THEN p.role IN ('resident', 'sanitaryInspector', 'coordinator', 'siteManager', 'fieldOperator', 'contractor')
      WHEN 'incident.readAll'      THEN p.role IN ('sanitaryInspector', 'coordinator', 'siteManager', 'fieldOperator', 'analyst')
      WHEN 'incident.changeStatus' THEN p.role IN ('sanitaryInspector', 'coordinator')
      WHEN 'user.manage'           THEN p.is_admin
      ELSE false
    END
    FROM public.profiles p
    WHERE p.id = auth.uid() AND p.status = 'active'
  ), false)
$$;
REVOKE ALL ON FUNCTION app_private.can(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app_private.can(text) TO authenticated;

-- Supabase grants every privilege on new public tables to anon and authenticated. Take them back, then grant only what is needed.
REVOKE ALL ON profiles, audit_logs FROM anon, authenticated;
GRANT SELECT ON profiles TO authenticated;
-- The only columns a user may change on their own profile. Not role, account_type, is_admin, status or email.
GRANT UPDATE (full_name, phone_number, language_code, area) ON profiles TO authenticated;

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;  -- no policies: only the backend's owner role reads or writes it

CREATE POLICY "profiles: read your own, admins read all" ON profiles FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR app_private.can('user.manage'));
CREATE POLICY "profiles: update your own" ON profiles FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid())) WITH CHECK (id = (SELECT auth.uid()));
