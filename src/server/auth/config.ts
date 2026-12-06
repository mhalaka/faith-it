import { createPrivateKey } from 'node:crypto';
import { z } from 'zod';
import { socialProviders } from '../../shared/account.ts';

const config = z.object({
  APP_ORIGIN: z.url(),
  AUTH_URL: z.url(),
  AUTH_PUBLIC_KEY: z.string().min(16),
  AUTH_ADMIN_KEY: z.string().min(16).optional(),
  AUTH_SESSION_KEY: z.string().regex(/^[\w-]{43}$/),
  AUTH_OFFLINE_PRIVATE_KEY: z.base64url(),
  AUTH_PASSKEYS: z.enum(['true', 'false']).default('false'),
  AUTH_OAUTH_PROVIDERS: z.string().default(''),
  AUTH_DEVELOPMENT_ORIGIN: z.url().optional(),
});

function serviceUrl(input: string, production: boolean, originOnly: boolean) {
  const url = new URL(input);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.hash || url.search || (originOnly && url.pathname !== '/') ||
      (url.protocol !== 'https:' && (production || !loopback || url.protocol !== 'http:'))) {
    throw new Error('Auth URLs require HTTPS, or loopback HTTP for development');
  }
  return url;
}

export function readAuthConfig(production: boolean, env: NodeJS.ProcessEnv = process.env) {
  if (!env.AUTH_URL && !production) return null;
  const parsed = config.safeParse(env);
  if (!parsed.success) throw new Error(`Invalid auth settings: ${parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')}`);
  const values = parsed.data;
  const origin = serviceUrl(values.APP_ORIGIN, production, true);
  const issuer = serviceUrl(values.AUTH_URL, production, false);
  const sessionKey = Buffer.from(values.AUTH_SESSION_KEY, 'base64url');
  const providers = z.array(z.enum(socialProviders)).max(3).safeParse(values.AUTH_OAUTH_PROVIDERS.split(',').map((item) => item.trim()).filter(Boolean));
  if (sessionKey.length !== 32 || !providers.success) throw new Error('Invalid session key or OAuth provider list');
  let signingKey;
  try {
    signingKey = createPrivateKey({ key: Buffer.from(values.AUTH_OFFLINE_PRIVATE_KEY, 'base64url'), format: 'der', type: 'pkcs8' });
    if (signingKey.asymmetricKeyDetails?.namedCurve !== 'prime256v1') throw new Error('Unexpected curve');
  } catch {
    throw new Error('AUTH_OFFLINE_PRIVATE_KEY must contain a P-256 PKCS#8 key');
  }
  return {
    origin: origin.origin,
    developmentOrigin: !production && values.AUTH_DEVELOPMENT_ORIGIN
      ? serviceUrl(values.AUTH_DEVELOPMENT_ORIGIN, false, true).origin : undefined,
    issuer: issuer.href.replace(/\/$/, ''),
    secureCookies: origin.protocol === 'https:',
    publicKey: values.AUTH_PUBLIC_KEY,
    adminKey: values.AUTH_ADMIN_KEY,
    passkeys: values.AUTH_PASSKEYS === 'true',
    providers: providers.data,
    sessionKey,
    signingKey,
  };
}

export type AuthConfig = NonNullable<ReturnType<typeof readAuthConfig>>;
