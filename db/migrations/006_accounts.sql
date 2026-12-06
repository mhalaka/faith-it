ALTER TABLE faith.users ADD COLUMN deletion_requested_at timestamptz;
ALTER TABLE faith.profiles DROP CONSTRAINT profiles_display_name_check;
ALTER TABLE faith.profiles ADD CHECK (char_length(display_name) <= 80);
ALTER TABLE faith.profiles ADD COLUMN age_band text NOT NULL DEFAULT 'unspecified'
  CHECK (age_band IN ('unspecified', 'under13', 'teen', 'adult'));
ALTER TABLE faith.profiles ADD COLUMN friend_requests text NOT NULL DEFAULT 'none'
  CHECK (friend_requests IN ('none', 'connections'));

-- Grant function-owner access to the small number of identity tables that require pre-session resolution.
DO $$ BEGIN
  EXECUTE format('CREATE POLICY identity_owner ON faith.users TO %I USING (true) WITH CHECK (true)', current_user);
  EXECUTE format('CREATE POLICY profile_migration ON faith.profiles TO %I USING (true) WITH CHECK (true)', current_user);
END $$;
UPDATE faith.profiles SET visibility = 'private' WHERE age_band <> 'adult';
DROP POLICY profile_migration ON faith.profiles;
ALTER TABLE faith.profiles ADD CHECK (age_band = 'adult' OR (visibility = 'private' AND friend_requests = 'none'));

ALTER TABLE faith.preferences ADD COLUMN onboarding_completed_at timestamptz;
ALTER TABLE faith.preferences ADD COLUMN preferred_translation text
  CHECK (preferred_translation IN ('nkjv', 'lsg1910', 'vandyke'));
ALTER TABLE faith.preferences ADD COLUMN spiritual_interests text[] NOT NULL DEFAULT '{}'
  CHECK (spiritual_interests <@ ARRAY['reading','prayer','journal','memorization','fasting'] AND array_position(spiritual_interests, NULL) IS NULL);
ALTER TABLE faith.preferences ADD COLUMN appearance jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(appearance) = 'object');

CREATE TABLE faith.profile_photos (
  owner_id uuid PRIMARY KEY REFERENCES faith.users ON DELETE CASCADE,
  image bytea NOT NULL CHECK (octet_length(image) BETWEEN 1 AND 65536)
);
ALTER TABLE faith.profile_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE faith.profile_photos FORCE ROW LEVEL SECURITY;
CREATE POLICY own_profile_photo ON faith.profile_photos TO faith_runtime
  USING (owner_id = faith.account_id()) WITH CHECK (owner_id = faith.account_id());
GRANT SELECT, INSERT, UPDATE, DELETE ON faith.profile_photos TO faith_runtime;

CREATE TABLE faith.account_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES faith.users ON DELETE CASCADE,
  provider_id uuid NOT NULL,
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  sealed_credentials bytea NOT NULL,
  scope text NOT NULL CHECK (scope IN ('full', 'mfa', 'recovery')),
  device_label text NOT NULL CHECK (char_length(device_label) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  access_expires_at timestamptz NOT NULL,
  UNIQUE (owner_id, provider_id)
);
ALTER TABLE faith.account_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE faith.account_sessions FORCE ROW LEVEL SECURITY;
CREATE POLICY own_session ON faith.account_sessions TO faith_runtime
  USING (owner_id = faith.account_id()) WITH CHECK (owner_id = faith.account_id());
DO $$ BEGIN
  EXECUTE format('CREATE POLICY identity_owner ON faith.account_sessions TO %I USING (true) WITH CHECK (true)', current_user);
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON faith.account_sessions TO faith_runtime;

CREATE FUNCTION faith.identity_account(issuer text, subject text) RETURNS uuid
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog
AS $$
  INSERT INTO faith.users AS u (identity_issuer, identity_subject) VALUES (issuer, subject)
  ON CONFLICT (identity_issuer, identity_subject) DO UPDATE SET identity_subject = excluded.identity_subject
  WHERE u.deletion_requested_at IS NULL RETURNING u.id
$$;

CREATE FUNCTION faith.session_owner(digest bytea) RETURNS TABLE (owner_id uuid, deletion_requested_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
  SELECT s.owner_id, u.deletion_requested_at FROM faith.account_sessions AS s
  JOIN faith.users AS u ON u.id = s.owner_id
  WHERE s.token_hash = digest AND s.expires_at > now() AND s.last_seen_at > now() - interval '7 days'
$$;

CREATE FUNCTION faith.lock_account_for_deletion() RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog
AS $$
  WITH changed AS (
    UPDATE faith.users SET deletion_requested_at = coalesce(deletion_requested_at, now())
    WHERE id = faith.account_id() RETURNING 1
  ) SELECT EXISTS (SELECT 1 FROM changed)
$$;

CREATE FUNCTION faith.finish_account_deletion() RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog
AS $$
  WITH removed AS (
    DELETE FROM faith.users WHERE id = faith.account_id() AND deletion_requested_at IS NOT NULL RETURNING 1
  ) SELECT EXISTS (SELECT 1 FROM removed)
$$;

REVOKE ALL ON FUNCTION faith.identity_account(text, text), faith.session_owner(bytea),
  faith.lock_account_for_deletion(), faith.finish_account_deletion() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION faith.identity_account(text, text), faith.session_owner(bytea),
  faith.lock_account_for_deletion(), faith.finish_account_deletion() TO faith_runtime;
