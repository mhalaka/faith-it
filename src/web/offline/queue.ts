import { deleteDB, openDB } from 'idb';
import type { DBSchema } from 'idb';
import { accountId, type AccountId } from '../../shared/identity.ts';
import { syncMutation, type SyncMutation } from '../../shared/sync.ts';

type SealedMutation = { mutationId: string; iv: ArrayBuffer; ciphertext: ArrayBuffer };
interface AccountDatabase extends DBSchema {
  mutations: { key: number; value: SealedMutation; indexes: { 'by-mutation-id': string } };
}

const namespace = (account: AccountId) => `faith-it-account-v1-${accountId.parse(account)}`;
const text = new TextEncoder();
const aad = (name: string, mutationId: string) => text.encode(`${name}:${mutationId}`);

/** The authenticated lifecycle owns the key and closes all account clients on logout. */
export async function openAccountQueue(account: AccountId, key: CryptoKey) {
  if (key.algorithm.name !== 'AES-GCM' || key.extractable || !key.usages.includes('encrypt') || !key.usages.includes('decrypt')) {
    throw new TypeError('The account queue requires a non-extractable AES-GCM encryption key');
  }

  const name = namespace(account);
  const db = await openDB<AccountDatabase>(name, 1, {
    upgrade(database) {
      const queue = database.createObjectStore('mutations', { autoIncrement: true });
      queue.createIndex('by-mutation-id', 'mutationId', { unique: true });
    },
    blocking(_current, _next, event) { (event.target as IDBDatabase).close(); },
  });

  return {
    async enqueue(input: SyncMutation) {
      const mutation = syncMutation.parse(input);
      const mutationId = mutation.mutationId.toLowerCase();
      const serialized = text.encode(JSON.stringify(mutation));
      if (serialized.byteLength > 60_000) throw new RangeError('The mutation exceeds the offline queue size limit');
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad(name, mutationId) }, key, serialized);
      await db.add('mutations', { mutationId, iv: iv.buffer, ciphertext });
    },
    async peek(limit = 50) {
      if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new RangeError('Queue limit must be between 1 and 50');
      const items = await db.getAll('mutations', undefined, limit);
      return Promise.all(items.map(async ({ mutationId, iv, ciphertext }) => {
        const bytes = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: aad(name, mutationId) }, key, ciphertext);
        return syncMutation.parse(JSON.parse(new TextDecoder().decode(bytes)));
      }));
    },
    async acknowledge(mutationId: string) {
      const transaction = db.transaction('mutations', 'readwrite');
      const id = await transaction.store.index('by-mutation-id').getKey(mutationId.toLowerCase());
      if (id !== undefined) await transaction.store.delete(id);
      await transaction.done;
    },
    close() { db.close(); },
  };
}

export function deleteAccountQueue(account: AccountId) {
  return deleteDB(namespace(account));
}
