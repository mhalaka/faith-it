CREATE TABLE faith.sync_streams (
  owner_id uuid PRIMARY KEY REFERENCES faith.users ON DELETE CASCADE,
  last_sequence bigint NOT NULL DEFAULT 0 CHECK (last_sequence >= 0)
);
CREATE TABLE faith.sync_receipts (
  owner_id uuid REFERENCES faith.sync_streams ON DELETE CASCADE,
  mutation_id uuid,
  request_sha256 bytea NOT NULL CHECK (octet_length(request_sha256) = 32),
  result jsonb NOT NULL CHECK (jsonb_typeof(result) = 'object'),
  applied_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, mutation_id)
);
CREATE TABLE faith.sync_changes (
  owner_id uuid REFERENCES faith.sync_streams ON DELETE CASCADE,
  sequence bigint CHECK (sequence > 0),
  entity text NOT NULL,
  record_id uuid NOT NULL,
  record_version integer NOT NULL CHECK (record_version > 0),
  deleted boolean NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, sequence)
);

-- Future sync services write these ledgers in the same transaction as the domain mutation.
-- The change feed stores identifiers and tombstones, never arbitrary user payloads.
DO $$
DECLARE stream_table text;
BEGIN
  FOREACH stream_table IN ARRAY ARRAY['sync_streams', 'sync_receipts', 'sync_changes'] LOOP
    EXECUTE format('ALTER TABLE faith.%I ENABLE ROW LEVEL SECURITY', stream_table);
    EXECUTE format('ALTER TABLE faith.%I FORCE ROW LEVEL SECURITY', stream_table);
    EXECUTE format('CREATE POLICY owned_sync ON faith.%I TO faith_runtime USING (owner_id = faith.account_id()) WITH CHECK (owner_id = faith.account_id())', stream_table);
  END LOOP;
END $$;
