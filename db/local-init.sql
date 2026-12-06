-- Known credentials for the localhost-only development database.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'faith_web') THEN
    CREATE ROLE faith_web LOGIN PASSWORD 'faith-local-web';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'faith_editor') THEN
    CREATE ROLE faith_editor LOGIN PASSWORD 'faith-local-editor';
  END IF;
END $$;
GRANT faith_runtime TO faith_web;
GRANT faith_content TO faith_editor;
