-- Run as the database provisioner. Service logins inherit exactly one capability role.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'faith_runtime') THEN
    CREATE ROLE faith_runtime NOLOGIN NOSUPERUSER NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'faith_content') THEN
    CREATE ROLE faith_content NOLOGIN NOSUPERUSER NOBYPASSRLS;
  END IF;
END $$;
