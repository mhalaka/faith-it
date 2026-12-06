import { randomBytes } from 'node:crypto';
import type { Session } from '@supabase/auth-js';
import type { Pool } from 'pg';
import { z } from 'zod';
import { accountId, type AccountId } from '../../shared/identity.ts';
import { inTransaction, withAccount } from '../database.ts';
import type { AuthConfig } from './config.ts';
import { seal, secretHash, unseal } from './crypto.ts';
import { provider, verifiedFactors } from './provider.ts';

const opaqueToken = /^[A-Za-z0-9_-]{43}$/;
const claims = z.object({ session_id: z.uuid(), exp: z.number().int(), aal: z.string().optional() });
const credentials = z.object({
  access_token: z.string(), refresh_token: z.string(), subject: z.uuid(), email: z.string(),
  recovery: z.boolean(), factor: z.uuid().optional(),
});

type Scope = 'full' | 'recovery' | 'mfa';
type StoredCredentials = z.infer<typeof credentials>;
type SessionRow = {
  id: string; owner_id: string; sealed_credentials: Buffer; scope: Scope; expires_at: Date;
  verified_at: Date; last_seen_at: Date; access_expires_at: Date; provider_id: string; device_label: string;
};

export type ActiveSession = {
  id: string; ownerId: AccountId; access: StoredCredentials; scope: Scope; expiresAt: Date;
  verifiedAt: Date; deletionPending: boolean; deviceLabel: string;
};

export class AuthUnavailable extends Error {}

function tokenClaims(token: string) {
  const part = token.split('.')[1];
  if (!part) throw new AuthUnavailable('Identity token is missing claims');
  return claims.parse(JSON.parse(Buffer.from(part, 'base64url').toString('utf8')));
}

function toCredentials(session: Session, recovery: boolean) {
  const { user } = session;
  if (!user.email_confirmed_at || !user.email) return null;
  const token = tokenClaims(session.access_token);
  const factor = token.aal === 'aal2' ? undefined : verifiedFactors(user)[0]?.id;
  const access = credentials.parse({
    access_token: session.access_token, refresh_token: session.refresh_token,
    subject: user.id, email: user.email, recovery, factor,
  });
  const scope: Scope = factor ? 'mfa' : recovery ? 'recovery' : 'full';
  return { access, scope, token };
}

export function deviceLabel(agent: string | undefined) {
  const source = agent ?? '';
  const platform = /Android/i.test(source) ? 'Android' : /iPhone|iPad/i.test(source) ? 'iOS' :
    /Windows/i.test(source) ? 'Windows' : /Macintosh/i.test(source) ? 'macOS' : /Linux/i.test(source) ? 'Linux' : '';
  const browser = /Edg\//i.test(source) ? 'Edge' : /Firefox\//i.test(source) ? 'Firefox' :
    /Chrome\//i.test(source) ? 'Chrome' : /Safari\//i.test(source) ? 'Safari' : 'Web';
  return platform ? `${browser} · ${platform}` : browser;
}

export function sessions(pool: Pool, config: AuthConfig) {
  const context = (hash: Buffer) => `faith-it:session:v1:${hash.toString('hex')}`;

  async function issue(identitySession: Session, agent: string, recovery = false) {
    // Read the identity record from Auth rather than trusting browser data or an auth-event payload.
    const result = await provider(config).getUser(identitySession.access_token);
    if (result.error || !result.data.user) throw new AuthUnavailable('Identity verification failed');
    const identity = toCredentials({ ...identitySession, user: result.data.user }, recovery);
    if (!identity) return null;
    return inTransaction(pool, async (db) => {
      const { rows } = await db.query<{ id: string | null }>('SELECT faith.identity_account($1, $2) AS id', [config.issuer, identity.access.subject]);
      if (!rows[0]?.id) return null;
      const owner = accountId.parse(rows[0].id);
      await db.query("SELECT set_config('faith.account_id', $1, true)", [owner]);
      await db.query('DELETE FROM faith.account_sessions WHERE owner_id = $1 AND (expires_at <= now() OR last_seen_at <= now() - interval \'7 days\')', [owner]);
      const token = randomBytes(32).toString('base64url');
      const hash = secretHash(token);
      const expiresAt = new Date(Date.now() + (identity.scope === 'full' ? 30 * 86_400_000 : 15 * 60_000));
      const registered = await db.query<{ id: string }>(`
        INSERT INTO faith.account_sessions (owner_id, provider_id, token_hash, sealed_credentials, scope, device_label, expires_at, access_expires_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (owner_id, provider_id) DO UPDATE SET token_hash = excluded.token_hash,
          sealed_credentials = excluded.sealed_credentials, scope = excluded.scope, last_seen_at = now(), verified_at = now(),
          device_label = excluded.device_label, expires_at = excluded.expires_at, access_expires_at = excluded.access_expires_at
        RETURNING id
      `, [owner, identity.token.session_id, hash, seal(identity.access, config.sessionKey, context(hash)),
        identity.scope, agent, expiresAt, new Date(identity.token.exp * 1000)]);
      const id = registered.rows[0]?.id;
      if (!id) throw new AuthUnavailable('Session registration failed');
      return { token, expiresAt, scope: identity.scope, owner, id };
    });
  }

  async function load(token: string | undefined, includePending = false): Promise<ActiveSession | null> {
    if (!token || !opaqueToken.test(token)) return null;
    const hash = secretHash(token);
    return inTransaction(pool, async (db) => {
      const resolved = await db.query<{ owner_id: string; deletion_requested_at: Date | null }>('SELECT * FROM faith.session_owner($1)', [hash]);
      const account = resolved.rows[0];
      if (!account || (account.deletion_requested_at && !includePending)) return null;
      const owner = accountId.parse(account.owner_id);
      await db.query("SELECT set_config('faith.account_id', $1, true)", [owner]);
      const lookup = await db.query<SessionRow>(`SELECT * FROM faith.account_sessions WHERE token_hash = $1
        AND expires_at > now() AND last_seen_at > now() - interval '7 days' FOR UPDATE`, [hash]);
      const row = lookup.rows[0];
      if (!row) return null;

      let access: StoredCredentials;
      try { access = credentials.parse(unseal(row.sealed_credentials, config.sessionKey, context(hash))); }
      catch { await db.query('DELETE FROM faith.account_sessions WHERE id = $1', [row.id]); return null; }
      let scope = row.scope;
      if (!account.deletion_requested_at && row.access_expires_at.getTime() < Date.now() + 30_000) {
        const refreshed = await provider(config).refreshSession({ refresh_token: access.refresh_token });
        if (refreshed.error && (!refreshed.error.status || refreshed.error.status === 429 || refreshed.error.status >= 500)) {
          throw new AuthUnavailable('The identity provider could not refresh the session');
        }
        const next = refreshed.data.session && toCredentials(refreshed.data.session, access.recovery);
        if (!next || next.access.subject !== access.subject || next.token.session_id !== row.provider_id) {
          await db.query('DELETE FROM faith.account_sessions WHERE id = $1', [row.id]);
          return null;
        }
        access = next.access;
        scope = next.scope;
        await db.query('UPDATE faith.account_sessions SET sealed_credentials = $2, access_expires_at = $3, scope = $4, last_seen_at = now() WHERE id = $1',
          [row.id, seal(access, config.sessionKey, context(hash)), new Date(next.token.exp * 1000), scope]);
      } else if (row.last_seen_at.getTime() < Date.now() - 60_000) {
        await db.query('UPDATE faith.account_sessions SET last_seen_at = now() WHERE id = $1', [row.id]);
      }
      return { id: row.id, ownerId: owner, access, scope, expiresAt: row.expires_at,
        verifiedAt: row.verified_at, deletionPending: !!account.deletion_requested_at, deviceLabel: row.device_label };
    });
  }

  async function revokeProvider(row?: Pick<SessionRow, 'sealed_credentials'> & { token_hash: Buffer }) {
    if (row) {
      try {
        const stored = credentials.parse(unseal(row.sealed_credentials, config.sessionKey, context(row.token_hash)));
        await provider(config).admin.signOut(stored.access_token, 'local');
      } catch { /* The authoritative application grant has been revoked. */ }
    }
  }

  async function revoke(owner: AccountId, id: string) {
    const result = await withAccount(pool, owner, (db) => db.query<{ token_hash: Buffer; sealed_credentials: Buffer }>(`
      DELETE FROM faith.account_sessions WHERE id = $1 RETURNING token_hash, sealed_credentials`, [id]));
    await revokeProvider(result.rows[0]);
  }

  async function revokeToken(token: string | undefined) {
    if (!token || !opaqueToken.test(token)) return;
    const hash = secretHash(token);
    const resolved = await pool.query<{ owner_id: string }>('SELECT owner_id FROM faith.session_owner($1)', [hash]);
    if (!resolved.rows[0]) return;
    const result = await withAccount(pool, accountId.parse(resolved.rows[0].owner_id), (db) =>
      db.query<{ token_hash: Buffer; sealed_credentials: Buffer }>(`DELETE FROM faith.account_sessions WHERE token_hash = $1
        RETURNING token_hash, sealed_credentials`, [hash]));
    await revokeProvider(result.rows[0]);
  }

  async function revokeOthers(owner: AccountId, except: string) {
    await withAccount(pool, owner, (db) => db.query('DELETE FROM faith.account_sessions WHERE id <> $1', [except]));
  }

  async function list(session: ActiveSession) {
    return withAccount(pool, session.ownerId, async (db) => (await db.query<{
      id: string; label: string; createdAt: Date; lastSeenAt: Date; current: boolean;
    }>(`SELECT id, device_label AS label, created_at AS "createdAt", last_seen_at AS "lastSeenAt", id = $1 AS current
      FROM faith.account_sessions WHERE expires_at > now() AND last_seen_at > now() - interval '7 days' AND scope = 'full'
      ORDER BY last_seen_at DESC`, [session.id])).rows);
  }

  return { issue, load, revoke, revokeToken, revokeOthers, list };
}
