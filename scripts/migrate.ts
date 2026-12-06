import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { readConfig } from '../src/server/config.ts';
import { createPool } from '../src/server/database.ts';

const directory = new URL('../db/migrations/', import.meta.url);
const names = (await readdir(directory)).sort();
if (!names.length || names.some((name, index) => !name.startsWith(`${String(index + 1).padStart(3, '0')}_`) || !name.endsWith('.sql'))) {
  throw new Error('Migrations must use consecutive numbers');
}
const migrations = await Promise.all(names.map(async (name) => {
  const sql = await readFile(new URL(name, directory), 'utf8');
  return { name, sql, hash: createHash('sha256').update(sql).digest('hex') };
}));

const pool = createPool(readConfig('migration').database);
try {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock(1818928627, 1)');
    await client.query(`
      CREATE SCHEMA IF NOT EXISTS faith_migrations;
      REVOKE ALL ON SCHEMA faith_migrations FROM PUBLIC;
      CREATE TABLE IF NOT EXISTS faith_migrations.applied (
        name text PRIMARY KEY, sha256 text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    const { rows } = await client.query<{ name: string; sha256: string }>(
      'SELECT name, sha256 FROM faith_migrations.applied ORDER BY name',
    );
    for (const [index, applied] of rows.entries()) {
      const expected = migrations[index];
      if (expected?.name !== applied.name || expected.hash !== applied.sha256) {
        throw new Error(`Migration history differs at ${applied.name}; add a new migration instead of editing applied SQL`);
      }
    }
    for (const migration of migrations.slice(rows.length)) {
      await client.query('BEGIN');
      try {
        await client.query(migration.sql);
        await client.query('INSERT INTO faith_migrations.applied (name, sha256) VALUES ($1, $2)', [migration.name, migration.hash]);
        await client.query('COMMIT');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
      process.stdout.write(`Applied ${migration.name}\n`);
    }
    if (rows.length === migrations.length) process.stdout.write('Database schema is up to date.\n');
  } finally {
    client.release(true);
  }
} finally {
  await pool.end();
}
