import { readFile } from 'node:fs/promises';
import { readConfig } from '../src/server/config.ts';
import { createPool, inTransaction } from '../src/server/database.ts';

const config = readConfig('migration');
const url = new URL(config.database.connectionString);
if (config.database.ssl !== false || url.username !== 'faith_owner' || url.pathname !== '/faith_it') {
  throw new Error('db:local-init requires the localhost Compose database and development owner');
}
const pool = createPool(config.database);
try {
  const roles = await readFile(new URL('../db/roles.sql', import.meta.url), 'utf8');
  const localRoles = await readFile(new URL('../db/local-init.sql', import.meta.url), 'utf8');
  await inTransaction(pool, async (client) => {
    await client.query('SELECT pg_advisory_xact_lock(1818928627, 1)');
    await client.query(roles);
    await client.query(localRoles);
  });
  process.stdout.write('Local database roles are ready.\n');
} finally {
  await pool.end();
}
