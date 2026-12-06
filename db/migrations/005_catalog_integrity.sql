ALTER TABLE catalog.bible_editions ADD UNIQUE (edition_key, source_key);
ALTER TABLE catalog.versions ADD UNIQUE (version_id, source_key);
ALTER TABLE catalog.bible_edition_books ADD COLUMN source_key text;
UPDATE catalog.bible_edition_books AS b SET source_key = e.source_key
FROM catalog.bible_editions AS e WHERE b.edition_key = e.edition_key;
ALTER TABLE catalog.bible_edition_books ALTER COLUMN source_key SET NOT NULL;
ALTER TABLE catalog.bible_edition_books ADD FOREIGN KEY (edition_key, source_key)
  REFERENCES catalog.bible_editions (edition_key, source_key);
ALTER TABLE catalog.bible_edition_books ADD FOREIGN KEY (book_version, source_key)
  REFERENCES catalog.versions (version_id, source_key);

CREATE INDEX ON catalog.calendar_events (gregorian_date, event_kind);
CREATE INDEX ON faith.activities (owner_id, local_day);
CREATE INDEX ON faith.group_memberships (member_id, group_id);
CREATE INDEX ON faith.notifications (due_at) WHERE sent_at IS NULL;
ALTER TABLE faith.sync_changes ADD CONSTRAINT sync_record_version_unique UNIQUE (owner_id, entity, record_id, record_version);
