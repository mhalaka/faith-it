CREATE TABLE catalog.bible_canons (
  canon_key text PRIMARY KEY,
  definition_version uuid NOT NULL REFERENCES catalog.versions
);
CREATE TABLE catalog.bible_books (
  book_key text PRIMARY KEY,
  testament text NOT NULL CHECK (testament IN ('old', 'new', 'deuterocanonical'))
);
CREATE TABLE catalog.canon_books (
  canon_key text REFERENCES catalog.bible_canons,
  book_key text REFERENCES catalog.bible_books,
  position integer NOT NULL CHECK (position > 0),
  PRIMARY KEY (canon_key, book_key), UNIQUE (canon_key, position)
);
CREATE TABLE catalog.bible_editions (
  edition_key text PRIMARY KEY,
  source_key text NOT NULL REFERENCES catalog.sources,
  versification text NOT NULL
);
CREATE TABLE catalog.bible_edition_books (
  edition_key text REFERENCES catalog.bible_editions,
  book_key text REFERENCES catalog.bible_books,
  book_version uuid NOT NULL REFERENCES catalog.versions,
  PRIMARY KEY (edition_key, book_key)
);
CREATE TABLE catalog.bible_verses (
  edition_key text,
  book_key text,
  chapter integer CHECK (chapter > 0),
  verse integer CHECK (verse > 0),
  -- Structural offsets reference the immutable book revision, which carries the text and provenance.
  text_start integer NOT NULL CHECK (text_start >= 0),
  text_length integer NOT NULL CHECK (text_length > 0),
  PRIMARY KEY (edition_key, book_key, chapter, verse),
  FOREIGN KEY (edition_key, book_key) REFERENCES catalog.bible_edition_books
);
CREATE TABLE catalog.prayer_sections (
  version_id uuid REFERENCES catalog.versions,
  position integer CHECK (position > 0),
  office_key text NOT NULL,
  tradition text NOT NULL CHECK (tradition IN ('church', 'adapted')),
  PRIMARY KEY (version_id, position)
);
CREATE TABLE catalog.saints (
  saint_key text PRIMARY KEY,
  coptic_month integer NOT NULL CHECK (coptic_month BETWEEN 1 AND 13),
  coptic_day integer NOT NULL CHECK (coptic_day BETWEEN 1 AND 30 AND (coptic_month < 13 OR coptic_day <= 6))
);
CREATE TABLE catalog.saint_biographies (
  saint_key text REFERENCES catalog.saints,
  version_id uuid REFERENCES catalog.versions,
  PRIMARY KEY (saint_key, version_id)
);
CREATE TABLE catalog.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_key text NOT NULL,
  gregorian_date date NOT NULL,
  event_kind text NOT NULL CHECK (event_kind IN ('feast', 'fast', 'season', 'commemoration', 'reading')),
  source_version uuid NOT NULL REFERENCES catalog.versions,
  saint_key text REFERENCES catalog.saints,
  UNIQUE (event_key, gregorian_date, source_version)
);
CREATE TABLE catalog.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id uuid NOT NULL REFERENCES catalog.versions,
  storage_key text NOT NULL UNIQUE,
  mime_type text NOT NULL,
  byte_length bigint NOT NULL CHECK (byte_length > 0),
  integrity_sha256 text NOT NULL CHECK (integrity_sha256 ~ '^[0-9a-f]{64}$')
);
CREATE TABLE catalog.retrieval_chunks (
  version_id uuid REFERENCES catalog.versions,
  position integer CHECK (position > 0),
  citation_locator text NOT NULL,
  search_terms tsvector NOT NULL,
  PRIMARY KEY (version_id, position)
);

CREATE TABLE faith.profiles (
  owner_id uuid PRIMARY KEY REFERENCES faith.users ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 80),
  avatar_key text,
  patron_saint text REFERENCES catalog.saints,
  home_church text,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'connections'))
);
CREATE TABLE faith.preferences (
  owner_id uuid PRIMARY KEY REFERENCES faith.users ON DELETE CASCADE,
  language faith.app_language NOT NULL DEFAULT 'en',
  time_zone text NOT NULL DEFAULT 'UTC',
  bible_edition text REFERENCES catalog.bible_editions,
  dashboard jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(dashboard) = 'object'),
  navigation jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(navigation) = 'object'),
  notification_preferences jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(notification_preferences) = 'object'),
  journal_cloud_opt_in boolean NOT NULL DEFAULT false
);
CREATE TABLE faith.goals (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  id uuid DEFAULT gen_random_uuid(),
  activity_kind text NOT NULL,
  title text NOT NULL,
  schedule jsonb NOT NULL CHECK (jsonb_typeof(schedule) = 'object'),
  target_count integer NOT NULL CHECK (target_count > 0),
  PRIMARY KEY (owner_id, id)
);
CREATE TABLE faith.activities (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  id uuid DEFAULT gen_random_uuid(),
  goal_id uuid,
  event_key text NOT NULL,
  activity_kind text NOT NULL,
  occurred_at timestamptz NOT NULL,
  local_day date NOT NULL,
  time_zone text NOT NULL,
  PRIMARY KEY (owner_id, id),
  UNIQUE (owner_id, event_key),
  FOREIGN KEY (owner_id, goal_id) REFERENCES faith.goals (owner_id, id)
);
CREATE TABLE faith.streaks (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  activity_kind text,
  current_length integer NOT NULL DEFAULT 0 CHECK (current_length >= 0),
  longest_length integer NOT NULL DEFAULT 0 CHECK (longest_length >= current_length),
  last_qualifying_day date,
  PRIMARY KEY (owner_id, activity_kind)
);
CREATE TABLE faith.personal_prayers (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  id uuid DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('personal', 'request')),
  ciphertext bytea NOT NULL CHECK (octet_length(ciphertext) >= 28),
  key_version integer NOT NULL CHECK (key_version > 0),
  PRIMARY KEY (owner_id, id)
);
CREATE TABLE faith.journal_entries (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  id uuid DEFAULT gen_random_uuid(),
  vault_id uuid NOT NULL,
  ciphertext bytea NOT NULL CHECK (octet_length(ciphertext) >= 28),
  key_version integer NOT NULL CHECK (key_version > 0),
  edited_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, id)
);
CREATE TABLE faith.journal_attachments (
  owner_id uuid,
  journal_id uuid,
  id uuid DEFAULT gen_random_uuid(),
  encrypted_object_key text NOT NULL UNIQUE,
  PRIMARY KEY (owner_id, journal_id, id),
  FOREIGN KEY (owner_id, journal_id) REFERENCES faith.journal_entries ON DELETE CASCADE
);
CREATE TABLE faith.reading_plans (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  id uuid DEFAULT gen_random_uuid(),
  title text NOT NULL,
  template_version uuid REFERENCES catalog.versions,
  PRIMARY KEY (owner_id, id)
);
CREATE TABLE faith.reading_plan_steps (
  owner_id uuid,
  plan_id uuid,
  step integer CHECK (step > 0),
  passage text NOT NULL,
  completed_at timestamptz,
  PRIMARY KEY (owner_id, plan_id, step),
  FOREIGN KEY (owner_id, plan_id) REFERENCES faith.reading_plans ON DELETE CASCADE
);
CREATE TABLE faith.memory_collections (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  id uuid DEFAULT gen_random_uuid(),
  title text NOT NULL,
  PRIMARY KEY (owner_id, id)
);
CREATE TABLE faith.memory_cards (
  owner_id uuid,
  collection_id uuid,
  id uuid DEFAULT gen_random_uuid(),
  edition_key text NOT NULL,
  book_key text NOT NULL,
  chapter integer NOT NULL,
  verse integer NOT NULL,
  next_review_at timestamptz,
  PRIMARY KEY (owner_id, collection_id, id),
  FOREIGN KEY (owner_id, collection_id) REFERENCES faith.memory_collections ON DELETE CASCADE,
  FOREIGN KEY (edition_key, book_key, chapter, verse) REFERENCES catalog.bible_verses
);
CREATE TABLE faith.memory_reviews (
  owner_id uuid,
  collection_id uuid,
  card_id uuid,
  id uuid DEFAULT gen_random_uuid(),
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  result text NOT NULL CHECK (result IN ('again', 'hard', 'good', 'easy')),
  PRIMARY KEY (owner_id, collection_id, card_id, id),
  FOREIGN KEY (owner_id, collection_id, card_id) REFERENCES faith.memory_cards ON DELETE CASCADE
);
CREATE TABLE faith.media_progress (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  asset_id uuid REFERENCES catalog.media_assets,
  progress_ms bigint NOT NULL DEFAULT 0 CHECK (progress_ms >= 0),
  PRIMARY KEY (owner_id, asset_id)
);
CREATE TABLE faith.friends (
  user_low uuid REFERENCES faith.users ON DELETE CASCADE,
  user_high uuid REFERENCES faith.users ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES faith.users ON DELETE CASCADE,
  state text NOT NULL CHECK (state IN ('pending', 'accepted')),
  PRIMARY KEY (user_low, user_high),
  CHECK (user_low < user_high AND requested_by IN (user_low, user_high))
);
CREATE TABLE faith.blocks (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  blocked_id uuid REFERENCES faith.users ON DELETE CASCADE,
  PRIMARY KEY (owner_id, blocked_id), CHECK (owner_id <> blocked_id)
);
CREATE TABLE faith.groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  audience text NOT NULL CHECK (audience IN ('private', 'church', 'youth')),
  created_by uuid REFERENCES faith.users ON DELETE SET NULL
);
CREATE TABLE faith.group_memberships (
  group_id uuid REFERENCES faith.groups ON DELETE CASCADE,
  member_id uuid REFERENCES faith.users ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'moderator', 'member')),
  PRIMARY KEY (group_id, member_id)
);
CREATE TABLE faith.group_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES faith.groups ON DELETE CASCADE,
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  expires_at timestamptz NOT NULL,
  redeemed_at timestamptz
);
CREATE TABLE faith.notifications (
  owner_id uuid REFERENCES faith.users ON DELETE CASCADE,
  id uuid DEFAULT gen_random_uuid(),
  category text NOT NULL,
  template_key text NOT NULL,
  due_at timestamptz NOT NULL,
  sent_at timestamptz,
  PRIMARY KEY (owner_id, id)
);
CREATE TABLE faith.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES faith.users ON DELETE SET NULL,
  provider text NOT NULL,
  provider_payment_id text NOT NULL,
  amount_minor bigint NOT NULL CHECK (amount_minor > 0),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  recurring boolean NOT NULL,
  state text NOT NULL,
  UNIQUE (provider, provider_payment_id)
);

DO $$
DECLARE owned_table text;
BEGIN
  FOREACH owned_table IN ARRAY ARRAY['profiles', 'preferences', 'goals', 'activities', 'streaks',
    'personal_prayers', 'journal_entries', 'journal_attachments', 'reading_plans', 'reading_plan_steps',
    'memory_collections', 'memory_cards', 'memory_reviews', 'media_progress', 'blocks', 'notifications', 'donations']
  LOOP
    EXECUTE format('ALTER TABLE faith.%I ENABLE ROW LEVEL SECURITY', owned_table);
    EXECUTE format('ALTER TABLE faith.%I FORCE ROW LEVEL SECURITY', owned_table);
    EXECUTE format('CREATE POLICY owned_rows ON faith.%I TO faith_runtime USING (owner_id = faith.account_id()) WITH CHECK (owner_id = faith.account_id())', owned_table);
  END LOOP;
  FOREACH owned_table IN ARRAY ARRAY['friends', 'groups', 'group_memberships', 'group_invitations']
  LOOP
    EXECUTE format('ALTER TABLE faith.%I ENABLE ROW LEVEL SECURITY', owned_table);
    EXECUTE format('ALTER TABLE faith.%I FORCE ROW LEVEL SECURITY', owned_table);
  END LOOP;
END $$;

-- Grant domain capabilities as services are implemented. Phase 1 exercises the owner boundary with these tables.
GRANT SELECT, INSERT, UPDATE ON faith.profiles, faith.preferences, faith.goals TO faith_runtime;
