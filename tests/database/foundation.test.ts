import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { readConfig } from '../../src/server/config.ts';
import { createPool, databaseReady, withAccount } from '../../src/server/database.ts';
import { importDrafts, readPublished, recordReview, registerSources, revokeSource } from '../../src/server/content/repository.ts';
import { readContent, searchContent } from '../../src/server/shell/store.ts';
import type { Draft, Source } from '../../src/server/content/validation.ts';
import { accountId } from '../../src/shared/identity.ts';

const configurations = [readConfig('migration'), readConfig('runtime'), readConfig('content')] as const;
if (configurations.some(({ database }) => database.ssl !== false || new URL(database.connectionString).pathname !== '/faith_it')) {
  throw new Error('Integration tests require the local Compose database');
}
const run = promisify(execFile);
const script = fileURLToPath(new URL('../../scripts/content.ts', import.meta.url));
const runContent = (...args: string[]) => run(process.execPath, [script, ...args]);

test('PostgreSQL enforces runtime identity and denies cross-account reads and writes', async (t) => {
  const [admin, runtime, editor] = configurations.map(({ database }) => createPool({ ...database, max: 1 })) as [
    ReturnType<typeof createPool>, ReturnType<typeof createPool>, ReturnType<typeof createPool>,
  ];
  const ids = [accountId.parse(randomUUID()), accountId.parse(randomUUID())] as const;
  t.after(async () => {
    try { await admin.query('DELETE FROM faith.users WHERE id = ANY($1::uuid[])', [[...ids]]); }
    finally { await Promise.all([admin.end(), runtime.end(), editor.end()]); }
  });

  assert.equal(await databaseReady(runtime), true);
  assert.equal(await databaseReady(admin), false);
  assert.equal(await databaseReady(editor), false);
  for (const id of ids) {
    await admin.query('INSERT INTO faith.users (id, identity_issuer, identity_subject) VALUES ($1, $2, $3)', [id, 'test-suite', id]);
    await withAccount(runtime, id, (client) => client.query('INSERT INTO faith.profiles (owner_id, display_name) VALUES ($1, $2)', [id, 'Test profile']));
  }

  assert.deepEqual((await runtime.query('SELECT owner_id FROM faith.profiles')).rows, []);
  for (const id of ids) {
    const profiles = await withAccount(runtime, id, (client) => client.query('SELECT owner_id FROM faith.profiles'));
    assert.deepEqual(profiles.rows, [{ owner_id: id }]);
  }
  const update = await withAccount(runtime, ids[0], (client) =>
    client.query('UPDATE faith.profiles SET display_name = $1 WHERE owner_id = $2', ['Blocked edit', ids[1]]));
  assert.equal(update.rowCount, 0);
  await assert.rejects(withAccount(runtime, ids[0], (client) =>
    client.query('INSERT INTO faith.preferences (owner_id) VALUES ($1)', [ids[1]])), { code: '42501' });
  assert.deepEqual((await runtime.query('SELECT owner_id FROM faith.profiles')).rows, []);
  await assert.rejects(withAccount(runtime, ids[0], (client) => client.query('SELECT * FROM faith.groups')), { code: '42501' });
  await assert.rejects(runtime.query('SELECT * FROM faith.journal_entries'), { code: '42501' });
  await assert.rejects(runtime.query('SELECT identity_subject FROM faith.users'), { code: '42501' });
  await assert.rejects(editor.query('SELECT * FROM faith.profiles'), { code: '42501' });
});

test('content import and publication preserve provenance, revisions and independent distribution rights', async (t) => {
  const [admin, runtime, editor] = configurations.map(({ database }) => createPool(database)) as [
    ReturnType<typeof createPool>, ReturnType<typeof createPool>, ReturnType<typeof createPool>,
  ];
  const slug = `fixture-${randomUUID()}`;
  const key = `${slug}-source`;
  const deniedKey = `${slug}-restricted`;
  const independentKey = `${slug}-second-source`;
  const workspace = await mkdtemp(join(tmpdir(), 'faith-content-test-'));
  t.after(async () => {
    try {
      await admin.query(`DELETE FROM catalog.review_events WHERE version_id IN (
        SELECT version_id FROM catalog.versions JOIN catalog.items USING (item_id) WHERE slug = $1
      )`, [slug]);
      await admin.query('DELETE FROM catalog.versions USING catalog.items WHERE versions.item_id = items.item_id AND items.slug = $1', [slug]);
      await admin.query('DELETE FROM catalog.items WHERE slug = $1', [slug]);
      await admin.query('DELETE FROM catalog.sources WHERE source_key = ANY($1::text[])', [[key, deniedKey, independentKey]]);
    } finally { await Promise.all([admin.end(), runtime.end(), editor.end(), rm(workspace, { recursive: true })]); }
  });

  const source: Source = { key, name: 'Internal test source', publisher: 'Faith It tests', url: 'https://example.test/fixture',
    edition: 'Internal v1', language: 'en', license: 'Internal fixture', uses: ['display', 'offline'],
    attribution: 'Faith It tests', review: 'verified', verifiedOn: '2020-01-01', evidence: 'Test-only permissions' };
  const restricted: Source = { ...source, key: deniedKey, uses: [], review: 'restricted' };
  const future: Source = { ...source, key: independentKey, edition: 'Internal v2', uses: ['display'] };
  const sourcesFile = join(workspace, 'sources.json');
  await writeFile(sourcesFile, JSON.stringify([source, restricted, future]));
  assert.match((await runContent('register', sourcesFile)).stdout, /3 source record/);
  await registerSources(editor, [source]);
  await assert.rejects(registerSources(editor, [{ ...source, edition: 'Changed under the same key' }]), /different metadata/);
  const draft: Draft = { kind: 'book', slug, language: 'en', version: 1, sourceKey: key, sourceLocator: 'Fixture paragraph 1',
    title: `Workflow ${slug}`, body: 'Text created for the automated publication test.' };
  const draftFile = join(workspace, 'draft.json');
  await writeFile(draftFile, JSON.stringify(draft));
  const initial = (await importDrafts(editor, [draft]))[0]!;
  assert.deepEqual(JSON.parse((await runContent('import', draftFile)).stdout), [initial]);
  await assert.rejects(importDrafts(editor, [{ ...draft, body: 'Changed under an existing revision' }]), /different content/);
  await assert.rejects(importDrafts(editor, [{ ...draft, version: 4, language: 'fr' }]), { code: '23503' });
  assert.equal(await readPublished(runtime, draft, 'display'), null);
  assert.deepEqual(await searchContent(runtime, 'en', slug), []);
  await assert.rejects(runtime.query('SELECT body FROM catalog.versions'), { code: '42501' });

  const record = (versionId: string, stage: 'theological_review' | 'approved' | 'published') =>
    recordReview(editor, { versionId, stage, actor: 'Test reviewer', evidence: 'Automated fixture' });
  await assert.rejects(record(initial.version_id, 'published'), /requires approval/);
  await assert.rejects(record(initial.version_id, 'approved'), /requires a theological review/);
  const approve = async (id: string) => { await record(id, 'theological_review'); await record(id, 'approved'); };
  await approve(initial.version_id);
  await record(initial.version_id, 'published');
  const display = await readPublished(runtime, draft, 'display');
  assert.equal(display?.source_key, key);
  assert.deepEqual(await searchContent(runtime, 'en', slug), [{ kind: 'book', slug, title: draft.title, edition: source.edition }]);
  assert.deepEqual(await searchContent(runtime, 'fr', slug), []);
  assert.equal((await readContent(runtime, 'book', slug, 'en'))?.body, draft.body);
  assert.equal(display?.edition, source.edition);
  assert.equal(display?.source_locator, draft.sourceLocator);
  assert.equal(display?.attribution, source.attribution);
  assert.equal((await readPublished(runtime, draft, 'offline'))?.body, draft.body);
  for (const use of ['share', 'audio', 'ai_retrieval'] as const) assert.equal(await readPublished(runtime, draft, use), null);

  const batchFile = join(workspace, 'drafts.csv');
  await writeFile(batchFile, [
    'kind,slug,language,version,sourceKey,sourceLocator,title,body',
    `book,${slug},en,2,${deniedKey},Fixture 2,Restricted revision,An unpublished fixture.`,
    `book,${slug},en,3,${independentKey},Fixture 3,Updated revision ${slug},A fixture with different rights.`,
  ].join('\n'));
  const batch = (await runContent('import', batchFile)).stdout;
  const [denied, next]: [{ version_id: string }, { version_id: string }] = JSON.parse(batch);
  await approve(denied.version_id);
  await assert.rejects(record(denied.version_id, 'published'), /verified source rights/);
  assert.equal((await readPublished(runtime, draft, 'display'))?.version, 1);
  await approve(next.version_id);
  await runContent('transition', next.version_id, 'published', 'Test publisher', 'Automated workflow');
  assert.equal((await readPublished(runtime, draft, 'display'))?.version, 3);
  assert.equal(await readPublished(runtime, draft, 'offline'), null);
  assert.deepEqual(await searchContent(runtime, 'en', slug), [{ kind: 'book', slug, title: `Updated revision ${slug}`, edition: future.edition }]);
  assert.equal(await revokeSource(editor, independentKey), true);
  assert.equal(await readContent(runtime, 'book', slug, 'en'), null);
  assert.deepEqual(await searchContent(runtime, 'en', slug), []);
  assert.equal(await readPublished(runtime, draft, 'display'), null);
  await assert.rejects(editor.query('UPDATE catalog.versions SET body = $1 WHERE version_id = $2', ['Mutated revision', next.version_id]), { code: '42501' });
});
