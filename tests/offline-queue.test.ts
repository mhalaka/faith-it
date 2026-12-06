import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { accountId } from '../src/shared/identity.ts';
import { deleteAccountQueue, openAccountQueue } from '../src/web/offline/queue.ts';

test('the browser queue is ordered, encrypted, segregated by account and deletable', async () => {
  const first = accountId.parse(randomUUID());
  const second = accountId.parse(randomUUID());
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const otherKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const a = await openAccountQueue(first, key);
  const b = await openAccountQueue(second, key);
  const wrongKey = await openAccountQueue(first, otherKey);
  try {
    const mutation = { mutationId: randomUUID(), recordId: randomUUID(), baseVersion: 0, entity: 'goal',
      operation: 'put', payload: { title: 'Keep private' } } as const;
    const next = { ...mutation, mutationId: randomUUID(), baseVersion: 1 };
    await a.enqueue(mutation);
    await a.enqueue(next);
    await assert.rejects(a.enqueue(mutation), { name: 'ConstraintError' });
    assert.deepEqual(await a.peek(), [mutation, next]);
    assert.deepEqual(await b.peek(), []);
    await assert.rejects(wrongKey.peek(), { name: 'OperationError' });
    await a.acknowledge(mutation.mutationId);
    assert.deepEqual(await a.peek(), [next]);
  } finally {
    a.close(); b.close(); wrongKey.close();
    await deleteAccountQueue(first);
    await deleteAccountQueue(second);
  }
  const fresh = await openAccountQueue(first, key);
  try { assert.deepEqual(await fresh.peek(), []); } finally { fresh.close(); await deleteAccountQueue(first); }
});
