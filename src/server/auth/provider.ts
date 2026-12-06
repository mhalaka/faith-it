import { AuthClient, type Session, type User } from '@supabase/auth-js';
import type { AuthConfig } from './config.ts';

export type ProviderTokens = Pick<Session, 'access_token' | 'refresh_token'>;

export function provider(config: AuthConfig, storage = new Map<string, string>(), elevated = false) {
  const key = elevated ? config.adminKey : config.publicKey;
  if (!key) throw new Error('An identity administration credential is required');
  return new AuthClient({
    url: config.issuer,
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    autoRefreshToken: false,
    detectSessionInUrl: false,
    skipAutoInitialize: true,
    persistSession: true,
    flowType: 'pkce',
    storageKey: 'faith-it-server',
    storage: {
      getItem: (name) => storage.get(name) ?? null,
      setItem: (name, value) => { storage.set(name, value); },
      removeItem: (name) => { storage.delete(name); },
    },
    experimental: { passkey: config.passkeys },
    fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8_000) }),
  });
}

export async function providerSession(config: AuthConfig, tokens: ProviderTokens) {
  const client = provider(config);
  const result = await client.setSession(tokens);
  if (result.error || !result.data.session) throw new Error('The identity session is unavailable');
  return client;
}

export function verifiedFactors(user: User) {
  return user.factors?.filter(({ status, factor_type }) => status === 'verified' && factor_type === 'totp') ?? [];
}
