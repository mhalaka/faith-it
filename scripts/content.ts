import { open } from 'node:fs/promises';
import { extname } from 'node:path';
import { DatabaseError } from 'pg';
import { ZodError } from 'zod';
import { readConfig } from '../src/server/config.ts';
import { createPool } from '../src/server/database.ts';
import { importDrafts, recordReview, registerSources, revokeSource } from '../src/server/content/repository.ts';
import { parseDrafts, parseSources, reviewEvent, slug } from '../src/server/content/validation.ts';

async function loadFile(path: string) {
  const handle = await open(path, 'r');
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size > 4 * 1024 * 1024) throw new Error('Supply a regular file of up to 4 MiB');
    return new TextDecoder('utf-8', { fatal: true }).decode(await handle.readFile());
  } finally {
    await handle.close();
  }
}

async function main([command, ...args]: string[]) {
  const [pathOrKey, status, actor, evidence] = args;
  const pool = createPool(readConfig('content').database);
  try {
    const { rows } = await pool.query<{ allowed: boolean }>(`
      SELECT NOT rolsuper AND NOT rolbypassrls AND NOT rolcreaterole AND NOT rolcreatedb AND NOT rolreplication
        AND pg_has_role(current_user, 'faith_content', 'USAGE')
        AND NOT pg_has_role(current_user, 'faith_runtime', 'MEMBER') AS allowed
      FROM pg_roles WHERE rolname = current_user
    `);
    if (!rows[0]?.allowed) throw new Error('CONTENT_DATABASE_URL must use the dedicated content role');

    if (command === 'register' && pathOrKey && extname(pathOrKey) === '.json' && args.length === 1) {
      const count = await registerSources(pool, parseSources(await loadFile(pathOrKey)));
      process.stdout.write(`Processed ${count} source record(s).\n`);
    } else if (command === 'import' && pathOrKey && args.length === 1) {
      const extension = extname(pathOrKey);
      if (extension !== '.json' && extension !== '.csv') throw new Error('Draft import requires a .json or .csv file');
      const versions = await importDrafts(pool, parseDrafts(await loadFile(pathOrKey), extension === '.csv' ? 'csv' : 'json'));
      process.stdout.write(`${JSON.stringify(versions, null, 2)}\n`);
    } else if (command === 'transition' && args.length === 4) {
      await recordReview(pool, reviewEvent.parse({ versionId: pathOrKey, stage: status, actor, evidence }));
      process.stdout.write('Review event recorded.\n');
    } else if (command === 'revoke' && args.length === 1) {
      const revoked = await revokeSource(pool, slug.parse(pathOrKey));
      process.stdout.write(revoked ? 'Source rights revoked.\n' : 'No active source was revoked.\n');
    } else {
      throw new Error('Use register <sources.json>, import <drafts.json|csv>, transition <version-id> <stage> <actor> <evidence> or revoke <source-key>');
    }
  } finally {
    await pool.end();
  }
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  const message = error instanceof ZodError
    ? error.issues.map(({ path, message }) => `${path.join('.') || 'input'}: ${message}`).join('\n')
    : error instanceof DatabaseError && error.code !== 'P0001' ? `Content operation rejected by PostgreSQL (${error.code ?? 'unknown'})`
    : error instanceof SyntaxError ? 'Invalid JSON document'
    : error instanceof Error ? error.message : 'Content operation failed';
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
}
