import type { Pool } from 'pg';
import type { z } from 'zod';
import { inTransaction } from '../database.ts';
import type { channel, Draft, ReviewEvent, Source } from './validation.ts';

type IdRow = { item_id: string };
type VersionRow = { version_id: string; version: number };

export async function registerSources(pool: Pool, records: readonly Source[]) {
  return inTransaction(pool, async (client) => {
    for (const item of records) {
      const values = [item.key, item.name, item.publisher, item.url, item.edition, item.language,
        item.license, [...item.uses].sort(), item.attribution, item.review, item.verifiedOn ?? null, item.evidence ?? null];
      const inserted = await client.query(`
        INSERT INTO catalog.sources (source_key, source_name, publisher, original_url, edition, language,
          license, permitted_uses, attribution, review_status, verified_on, evidence)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        ON CONFLICT (source_key) DO NOTHING
      `, values);
      if (inserted.rowCount) continue;
      const matching = await client.query(`
        SELECT 1 FROM catalog.sources WHERE source_key = $1 AND ROW(source_name, publisher, original_url,
          edition, language, license, permitted_uses, attribution, review_status, verified_on, evidence)
        IS NOT DISTINCT FROM ROW($2::text, $3::text, $4::text, $5::text, $6::catalog.language, $7::text,
          $8::catalog.use_channel[], $9::text, $10::text, $11::date, $12::text)
      `, values);
      if (!matching.rowCount) throw new Error(`Source ${item.key} already exists with different metadata; register a new source key`);
    }
    return records.length;
  });
}

export async function importDrafts(pool: Pool, drafts: readonly Draft[]) {
  return inTransaction(pool, async (client) => {
    const versions: VersionRow[] = [];
    for (const item of drafts) {
      const identity = [item.kind, item.slug, item.language];
      await client.query('INSERT INTO catalog.items (kind, slug, language) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', identity);
      const { rows } = await client.query<IdRow>('SELECT item_id FROM catalog.items WHERE kind = $1 AND slug = $2 AND language = $3', identity);
      const id = rows[0]?.item_id;
      if (!id) throw new Error('Content item identity is unavailable');
      const values = [id, item.version, item.language, item.sourceKey, item.sourceLocator, item.title, item.body];
      const inserted = await client.query<VersionRow>(`
        INSERT INTO catalog.versions (item_id, version, language, source_key, source_locator, title, body)
        VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (item_id, version) DO NOTHING
        RETURNING version_id, version
      `, values);
      const matching = inserted.rows[0] ?? (await client.query<VersionRow>(`
        SELECT version_id, version FROM catalog.versions WHERE item_id = $1 AND version = $2
          AND (language, source_key, source_locator, title, body) = ($3, $4, $5, $6, $7)
      `, values)).rows[0];
      if (!matching) throw new Error(`Version ${item.version} for ${item.slug}/${item.language} already has different content`);
      versions.push(matching);
    }
    return versions;
  });
}

export async function recordReview(pool: Pool, event: ReviewEvent) {
  await pool.query('INSERT INTO catalog.review_events (version_id, stage, actor, evidence) VALUES ($1, $2, $3, $4)',
    [event.versionId, event.stage, event.actor, event.evidence]);
}

export async function revokeSource(pool: Pool, key: string) {
  const { rows } = await pool.query<{ revoked: boolean }>('SELECT catalog.revoke_source($1) AS revoked', [key]);
  return rows[0]?.revoked === true;
}

type ContentIdentity = Pick<Draft, 'kind' | 'slug' | 'language'>;
type PublishedContent = VersionRow & { edition: string; source_key: string; attribution: string; source_locator: string; title: string; body: string };

export async function readPublished(pool: Pool, identity: ContentIdentity, use: z.infer<typeof channel>) {
  const { rows } = await pool.query<PublishedContent>('SELECT * FROM catalog.read_published($1, $2, $3, $4)',
    [identity.kind, identity.slug, identity.language, use]);
  return rows[0] ?? null;
}
