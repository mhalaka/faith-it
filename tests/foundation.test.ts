import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { buildApp } from '../src/server/app.ts';
import { readConfig } from '../src/server/config.ts';
import { createPool } from '../src/server/database.ts';
import { parseDrafts, parseSources } from '../src/server/content/validation.ts';
import { syncRequest, syncResponse } from '../src/shared/sync.ts';

const exampleUrl = 'postgresql://local:example@127.0.0.1:5432/faith_it';

test('validates environment without requiring operator secrets or leaking malformed values', () => {
  const config = readConfig('runtime', { DATABASE_URL: exampleUrl, DATABASE_TLS: 'disable' });
  assert.equal(config.port, 3000);
  assert.equal(config.database.ssl, false);
  assert.throws(() => readConfig('runtime', { DATABASE_URL: 'rejected-private-value' }), (error: Error) =>
    error.message.includes('DATABASE_URL') && !error.message.includes('rejected-private-value'));
  assert.throws(() => readConfig('runtime', { DATABASE_URL: `${exampleUrl}?sslmode=disable` }), /without query/);
  assert.throws(() => readConfig('runtime', { DATABASE_URL: exampleUrl, DATABASE_TLS: 'disable', NODE_ENV: 'production' }), /local development/);
  assert.throws(() => readConfig('runtime', { DATABASE_URL: exampleUrl.replace('127.0.0.1', 'example.org'), DATABASE_TLS: 'disable' }), /local development/);
  assert.throws(() => readConfig('runtime', { DATABASE_URL: exampleUrl, DATABASE_CA_FILE: '/missing-test-certificate.pem' }), /DATABASE_CA_FILE/);
  assert.deepEqual(readConfig('runtime', { DATABASE_URL: exampleUrl }).database.ssl, { rejectUnauthorized: true, ca: undefined });
});

test('liveness is independent of PostgreSQL and readiness fails closed with an opaque response', async (t) => {
  const pool = createPool({ connectionString: 'postgresql://local:example@127.0.0.1:1/faith_it', connectionTimeoutMillis: 250 });
  const app = await buildApp({ pool });
  t.after(() => app.close());

  const health = await app.inject('/api/v1/health');
  assert.equal(health.statusCode, 200);
  assert.deepEqual(health.json(), { status: 'ok' });
  assert.equal(health.headers['cache-control'], 'no-store');
  assert.match(String(health.headers['content-security-policy']), /frame-ancestors 'none'/);
  const readiness = await app.inject('/api/v1/ready');
  assert.equal(readiness.statusCode, 503);
  assert.deepEqual(readiness.json(), { status: 'unavailable' });
  assert.equal(readiness.headers['cache-control'], 'no-store');
  const content = await app.inject('/api/v1/content');
  assert.equal(content.statusCode, 404);
  assert.equal(content.headers['cache-control'], 'no-store');
  assert.equal((await app.inject('/admin')).statusCode, 404);
});

const draft = { kind: 'book', slug: 'review-fixture', language: 'cop', version: 1, sourceKey: 'fixture-source',
  sourceLocator: 'Fixture paragraph 1', title: 'Test fixture', body: 'Internal workflow validation.' };

test('validates manual and bulk imports and preserves plain text and language', () => {
  assert.deepEqual(parseDrafts(JSON.stringify(draft), 'json'), [draft]);
  assert.deepEqual(parseDrafts(JSON.stringify([draft, { ...draft, version: 2 }]), 'json').map(({ version }) => version), [1, 2]);
  const heading = 'kind,slug,language,version,sourceKey,sourceLocator,title,body';
  const line = 'book,review-fixture,cop,1,fixture-source,Fixture paragraph 1,Test fixture,"One, two\nthree"';
  assert.equal(parseDrafts(`${heading}\n${line}`, 'csv')[0]?.body, 'One, two\nthree');
  assert.throws(() => parseDrafts(`${heading.replace('title', 'body')}\n${line}`, 'csv'), /headers/);
  assert.throws(() => parseDrafts(JSON.stringify({ ...draft, body: ' ' }), 'json'));
  assert.throws(() => parseDrafts(JSON.stringify({ ...draft, state: 'published' }), 'json'));
  assert.throws(() => parseDrafts(JSON.stringify({ ...draft, version: '01' }), 'json'));
});

test('the checked-in registry includes exact edition metadata and grants no rights to restricted entries', async () => {
  const records = parseSources(await readFile(new URL('../content/sources.json', import.meta.url), 'utf8'));
  assert.equal(new Set(records.map(({ key }) => key)).size, records.length);
  const segond = records.find(({ key }) => key === 'ebible-fralsg');
  assert.equal(segond?.license, 'Public domain (edition text)');
  const reader = records.find(({ key }) => key === 'coptic-reader');
  assert.equal(reader?.review, 'restricted');
  assert.deepEqual(reader?.uses, []);
  assert.throws(() => parseSources(JSON.stringify({ ...reader, uses: ['offline'] })));
  assert.throws(() => parseSources(JSON.stringify({ ...segond, evidence: undefined })));
  assert.throws(() => parseSources(JSON.stringify({ ...segond, url: 'https://account:private@example.test/source' })));
});

test('sync rejects duplicate IDs, private scope and plaintext journal uploads', () => {
  const base = { mutationId: randomUUID(), recordId: randomUUID(), baseVersion: 0, operation: 'put' };
  const mutation = { ...base, entity: 'goal', payload: { title: 'Reading' } };
  const batch = { protocol: 1, cursor: null, mutations: [mutation] };
  assert.equal(syncRequest.safeParse(batch).success, true);
  assert.equal(syncRequest.safeParse({ ...batch, mutations: [mutation, { ...mutation, mutationId: mutation.mutationId.toUpperCase() }] }).success, false);
  assert.equal(syncRequest.safeParse({ ...batch, accountId: randomUUID() }).success, false);
  const journal = { ...base, entity: 'journal', payload: { storage: 'cloud', vaultId: randomUUID(), keyVersion: 1, ciphertext: 'A'.repeat(40) } };
  assert.equal(syncRequest.safeParse({ ...batch, mutations: [journal] }).success, true);
  assert.equal(syncRequest.safeParse({ ...batch, mutations: [{ ...journal, payload: { ...journal.payload, storage: 'local' } }] }).success, false);
  assert.equal(syncRequest.safeParse({ ...batch, mutations: [{ ...journal, payload: { ...journal.payload, body: 'Private journal' } }] }).success, false);
  assert.equal(syncResponse.safeParse({ protocol: 1, cursor: 'opaque', hasMore: false, receipts: [],
    changes: [{ entity: 'goal', recordId: base.recordId, version: 1, deleted: true }] }).success, true);
});
