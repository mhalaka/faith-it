CREATE TYPE catalog.content_kind AS ENUM (
  'bible', 'prayer', 'calendar', 'saint', 'katameros', 'liturgy', 'psalmody', 'tasbeha', 'difnar',
  'hymn', 'pascha', 'sacrament', 'coptic_language', 'commentary', 'book', 'audio', 'image', 'plan'
);
CREATE TYPE catalog.use_channel AS ENUM ('display', 'offline', 'share', 'audio', 'ai_retrieval');
CREATE TYPE catalog.stage AS ENUM ('theological_review', 'approved', 'published');

CREATE TABLE catalog.sources (
  source_key text PRIMARY KEY CHECK (source_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  source_name text NOT NULL CHECK (btrim(source_name) <> ''),
  publisher text NOT NULL CHECK (btrim(publisher) <> ''),
  original_url text NOT NULL CHECK (original_url ~ '^https://[^[:space:]]+$'),
  edition text NOT NULL CHECK (btrim(edition) <> ''),
  language catalog.language NOT NULL,
  license text NOT NULL CHECK (btrim(license) <> ''),
  permitted_uses catalog.use_channel[] NOT NULL DEFAULT '{}',
  attribution text NOT NULL CHECK (btrim(attribution) <> ''),
  review_status text NOT NULL CHECK (review_status IN ('candidate', 'verified', 'restricted')),
  verified_on date,
  evidence text,
  revoked_at timestamptz,
  UNIQUE (source_key, language),
  CHECK (array_position(permitted_uses, NULL) IS NULL),
  CHECK (review_status = 'verified' OR cardinality(permitted_uses) = 0),
  CHECK (review_status <> 'verified' OR (
    verified_on IS NOT NULL AND evidence IS NOT NULL AND btrim(evidence) <> ''
    AND cardinality(permitted_uses) > 0
  ))
);

CREATE TABLE catalog.items (
  item_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind catalog.content_kind NOT NULL,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  language catalog.language NOT NULL,
  UNIQUE (kind, slug, language),
  UNIQUE (item_id, language)
);

CREATE TABLE catalog.versions (
  version_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  language catalog.language NOT NULL,
  source_key text NOT NULL,
  source_locator text NOT NULL CHECK (btrim(source_locator) <> ''),
  title text NOT NULL CHECK (btrim(title) <> ''),
  body text NOT NULL CHECK (btrim(body) <> ''),
  imported_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_id, version),
  FOREIGN KEY (item_id, language) REFERENCES catalog.items (item_id, language),
  FOREIGN KEY (source_key, language) REFERENCES catalog.sources (source_key, language)
);

CREATE TABLE catalog.review_events (
  version_id uuid NOT NULL REFERENCES catalog.versions,
  stage catalog.stage NOT NULL,
  actor text NOT NULL CHECK (btrim(actor) <> ''),
  recorded_by name NOT NULL DEFAULT session_user,
  evidence text NOT NULL CHECK (btrim(evidence) <> ''),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (version_id, stage)
);

CREATE FUNCTION catalog.check_review_event() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog
AS $$
DECLARE revision catalog.versions%ROWTYPE;
BEGIN
  SELECT * INTO STRICT revision FROM catalog.versions WHERE version_id = NEW.version_id;
  -- Serialize publication decisions for all revisions of the same item.
  PERFORM 1 FROM catalog.items WHERE item_id = revision.item_id FOR UPDATE;
  IF NEW.stage = 'approved' AND NOT EXISTS (
    SELECT 1 FROM catalog.review_events WHERE version_id = NEW.version_id AND stage = 'theological_review'
  ) THEN RAISE EXCEPTION 'Approval requires a theological review'; END IF;
  IF NEW.stage = 'published' THEN
    IF NOT EXISTS (
      SELECT 1 FROM catalog.review_events WHERE version_id = NEW.version_id AND stage = 'approved'
    ) THEN RAISE EXCEPTION 'Publication requires approval'; END IF;
    IF NOT EXISTS (
      SELECT 1 FROM catalog.sources
      WHERE source_key = revision.source_key AND review_status = 'verified'
        AND verified_on <= current_date AND revoked_at IS NULL AND cardinality(permitted_uses) > 0
    ) THEN RAISE EXCEPTION 'Publication requires current, verified source rights'; END IF;
    IF EXISTS (
      SELECT 1 FROM catalog.versions AS v JOIN catalog.review_events AS e USING (version_id)
      WHERE v.item_id = revision.item_id AND v.version > revision.version AND e.stage = 'published'
    ) THEN RAISE EXCEPTION 'A newer revision is already published'; END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION catalog.check_review_event() FROM PUBLIC;
CREATE TRIGGER review_transition BEFORE INSERT ON catalog.review_events
FOR EACH ROW EXECUTE FUNCTION catalog.check_review_event();

CREATE FUNCTION catalog.revoke_source(target text) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog
AS $$
  WITH revoked AS (
    UPDATE catalog.sources SET revoked_at = clock_timestamp()
    WHERE source_key = target AND revoked_at IS NULL RETURNING 1
  ) SELECT EXISTS (SELECT 1 FROM revoked)
$$;
REVOKE ALL ON FUNCTION catalog.revoke_source(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION catalog.revoke_source(text) TO faith_content;

CREATE FUNCTION catalog.read_published(requested_kind catalog.content_kind, requested_slug text,
  requested_language catalog.language, requested_use catalog.use_channel)
RETURNS TABLE (version_id uuid, version integer, source_key text, edition text, attribution text,
  source_locator text, title text, body text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
  SELECT v.version_id, v.version, v.source_key, s.edition, s.attribution, v.source_locator, v.title, v.body
  FROM catalog.items AS i
  CROSS JOIN LATERAL (
    SELECT revision.* FROM catalog.versions AS revision
    JOIN catalog.review_events AS event USING (version_id)
    WHERE revision.item_id = i.item_id AND event.stage = 'published'
    ORDER BY revision.version DESC LIMIT 1
  ) AS v
  JOIN catalog.sources AS s ON s.source_key = v.source_key
  WHERE i.kind = requested_kind AND i.slug = requested_slug AND i.language = requested_language
    AND s.revoked_at IS NULL AND s.review_status = 'verified' AND s.verified_on <= current_date
    AND requested_use = ANY (s.permitted_uses)
$$;
REVOKE ALL ON FUNCTION catalog.read_published(catalog.content_kind, text, catalog.language, catalog.use_channel) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION catalog.read_published(catalog.content_kind, text, catalog.language, catalog.use_channel)
  TO faith_runtime, faith_content;

GRANT SELECT ON catalog.sources, catalog.items, catalog.versions, catalog.review_events TO faith_content;
GRANT INSERT (source_key, source_name, publisher, original_url, edition, language, license,
  permitted_uses, attribution, review_status, verified_on, evidence) ON catalog.sources TO faith_content;
GRANT INSERT (kind, slug, language) ON catalog.items TO faith_content;
GRANT INSERT (item_id, version, language, source_key, source_locator, title, body) ON catalog.versions TO faith_content;
GRANT INSERT (version_id, stage, actor, evidence) ON catalog.review_events TO faith_content;
