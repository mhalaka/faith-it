ALTER TABLE faith.notifications ADD COLUMN read_at timestamptz;
CREATE INDEX notifications_inbox ON faith.notifications (owner_id, due_at DESC, id) WHERE sent_at IS NOT NULL;

GRANT SELECT ON faith.streaks, faith.activities, faith.notifications TO faith_runtime;
GRANT UPDATE (read_at) ON faith.notifications TO faith_runtime;

-- Resolve the current published revision and its display rights before matching the title.
CREATE FUNCTION catalog.search_display(requested_language catalog.language, search_text text)
RETURNS TABLE (kind catalog.content_kind, slug text, title text, edition text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
  SELECT i.kind, i.slug, published.title, published.edition
  FROM catalog.items AS i
  CROSS JOIN LATERAL catalog.read_published(i.kind, i.slug, i.language, 'display') AS published
  WHERE i.language = requested_language AND char_length(btrim(search_text)) BETWEEN 2 AND 120
    AND char_length(i.slug) <= 160
    AND strpos(lower(published.title), lower(btrim(search_text))) > 0
  ORDER BY (lower(published.title) = lower(btrim(search_text))) DESC, published.title, i.kind, i.slug
  LIMIT 20
$$;
REVOKE ALL ON FUNCTION catalog.search_display(catalog.language, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION catalog.search_display(catalog.language, text) TO faith_runtime;
