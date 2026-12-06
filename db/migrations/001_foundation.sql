CREATE SCHEMA faith;
CREATE SCHEMA catalog;
REVOKE ALL ON SCHEMA faith, catalog FROM PUBLIC;
GRANT USAGE ON SCHEMA faith, catalog TO faith_runtime;
GRANT USAGE ON SCHEMA catalog TO faith_content;

CREATE TYPE faith.app_language AS ENUM ('en', 'fr', 'ar');
CREATE TYPE catalog.language AS ENUM ('en', 'fr', 'ar', 'cop');

CREATE TABLE faith.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_issuer text NOT NULL,
  identity_subject text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (identity_issuer, identity_subject)
);

CREATE FUNCTION faith.account_id() RETURNS uuid
LANGUAGE sql STABLE SET search_path = pg_catalog
AS $$ SELECT nullif(current_setting('faith.account_id', true), '')::uuid $$;
REVOKE ALL ON FUNCTION faith.account_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION faith.account_id() TO faith_runtime;

ALTER TABLE faith.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE faith.users FORCE ROW LEVEL SECURITY;
CREATE POLICY own_identity ON faith.users TO faith_runtime USING (id = faith.account_id());
GRANT SELECT (id, created_at) ON faith.users TO faith_runtime;
