import { Pool } from 'pg';
import type { PoolClient, PoolConfig } from 'pg';
import { accountId, type AccountId } from '../shared/identity.ts';

export function createPool(config: PoolConfig) {
  const pool = new Pool({ max: 5, connectionTimeoutMillis: 5_000, statement_timeout: 15_000, ...config });
  pool.on('error', () => process.stderr.write('An idle database connection was closed unexpectedly.\n'));
  return pool;
}

export async function inTransaction<T>(pool: Pool, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let destroy = false;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch { destroy = true; }
    throw error;
  } finally {
    client.release(destroy);
  }
}

/** Call only after server-side authentication resolves the internal account ID. */
export function withAccount<T>(pool: Pool, id: AccountId, work: (client: PoolClient) => Promise<T>) {
  return inTransaction(pool, async (client) => {
    await client.query('SELECT set_config(\'faith.account_id\', $1, true)', [accountId.parse(id)]);
    return work(client);
  });
}

export async function databaseReady(pool: Pool) {
  const { rows } = await pool.query<{ ready: boolean }>(`
    SELECT NOT role.rolsuper AND NOT role.rolbypassrls AND NOT role.rolcreaterole
      AND NOT role.rolcreatedb AND NOT role.rolreplication
      AND pg_has_role(current_user, 'faith_runtime', 'USAGE')
      AND NOT pg_has_role(current_user, 'faith_content', 'MEMBER')
      AND NOT pg_has_role(current_user, namespace.nspowner, 'MEMBER')
      AND NOT has_schema_privilege(current_user, 'faith_migrations', 'USAGE') AS ready
    FROM pg_roles AS role CROSS JOIN pg_namespace AS namespace
    WHERE role.rolname = current_user AND namespace.nspname = 'faith'
      AND EXISTS (
        SELECT 1 FROM pg_class AS relation WHERE relation.relnamespace = namespace.oid
          AND relation.relname = 'sync_record_version_unique' AND relation.relkind = 'i'
      )
  `);
  return rows[0]?.ready === true;
}
