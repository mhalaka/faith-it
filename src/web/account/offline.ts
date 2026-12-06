import { deleteDB, openDB } from 'idb';
import type { DBSchema } from 'idb';

type Grant = { grant: string; publicKey: JsonWebKey };
interface OfflineDatabase extends DBSchema {
  permits: { key: string; value: { grant: string; publicKey: CryptoKey } };
}

const dbName = 'faith-it-offline-access-v1';
const identifier = 'current';
const tombstone = 'faith-it.logout-pending';
const cookieName = (type: 'signed_out' | 'offline_session') => `${location.protocol === 'https:' ? '__Host-' : ''}faith_${type}`;

function fromBase64Url(input: string) {
  return Uint8Array.from(atob(input.replaceAll('-', '+').replaceAll('_', '/')), (character) => character.charCodeAt(0));
}

function database() {
  return openDB<OfflineDatabase>(dbName, 1, {
    upgrade(db) { db.createObjectStore('permits'); },
    blocking(_old, _new, event) { (event.target as IDBDatabase).close(); },
  });
}

export async function rememberOffline(grant: Grant) {
  if (!('indexedDB' in window) || !crypto.subtle) return;
  try {
    const publicKey = await crypto.subtle.importKey('jwk', grant.publicKey, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const db = await database();
    try { await db.put('permits', { grant: grant.grant, publicKey }, identifier); }
    finally { db.close(); }
  } catch { /* Online access remains available when offline storage is unavailable. */ }
}

export function logoutPending() {
  try { return localStorage.getItem(tombstone) === '1'; } catch { return false; }
}

export async function offlineAllowed() {
  if (logoutPending() || document.cookie.split(';').some((item) => item.trim() === `${cookieName('signed_out')}=1`)) return false;
  try {
    const db = await database();
    const record = await db.get('permits', identifier).finally(() => db.close());
    if (!record) return false;
    const [message, signature, trailing] = record.grant.split('.');
    if (!message || !signature || trailing !== undefined) return false;
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, record.publicKey, fromBase64Url(signature), new TextEncoder().encode(message))) return false;
    const permit: { version?: number; origin?: string; account?: string; session?: string; expiration?: number } = JSON.parse(new TextDecoder().decode(fromBase64Url(message)));
    const now = Math.floor(Date.now() / 1000);
    const sameSession = document.cookie.split(';').some((item) => item.trim() === `${cookieName('offline_session')}=${permit.session}`);
    return permit.version === 1 && permit.origin === location.origin && !!permit.account && !!permit.session && sameSession &&
      typeof permit.expiration === 'number' && permit.expiration > now && permit.expiration <= now + 86400;
  } catch { return false; }
}

export async function forgetOffline() {
  try { await deleteDB(dbName); } catch { /* Logout suppression remains in effect. */ }
}

export function markLogout() {
  document.cookie = `${cookieName('signed_out')}=1; Path=/; SameSite=Strict${location.protocol === 'https:' ? '; Secure' : ''}`;
  try { localStorage.setItem(tombstone, '1'); } catch { /* The cookie remains available to the server. */ }
}

export function completeLogout() {
  document.cookie = `${cookieName('signed_out')}=; Path=/; Max-Age=0; SameSite=Strict${location.protocol === 'https:' ? '; Secure' : ''}`;
  try { localStorage.removeItem(tombstone); } catch { /* The browser cookie has been cleared. */ }
}
