import { createHmac, generateKeyPairSync, randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';

const secret = randomBytes(48).toString('base64url');
const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
function developmentKey(role: 'anon' | 'service_role') {
  const payload = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ iss: 'faith-it-local', role, exp: 2147483647 })}`;
  return `${payload}.${createHmac('sha256', secret).update(payload).digest('base64url')}`;
}

const values = {
  FAITH_LOCAL_AUTH_JWT: secret,
  FAITH_LOCAL_IDENTITY_DB_PASSWORD: randomBytes(24).toString('base64url'),
  AUTH_URL: 'http://127.0.0.1:54321',
  APP_ORIGIN: 'http://localhost:3000',
  AUTH_DEVELOPMENT_ORIGIN: 'http://localhost:5173',
  AUTH_PUBLIC_KEY: developmentKey('anon'),
  AUTH_ADMIN_KEY: developmentKey('service_role'),
  AUTH_SESSION_KEY: randomBytes(32).toString('base64url'),
  AUTH_OFFLINE_PRIVATE_KEY: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64url'),
  AUTH_PASSKEYS: 'true',
};

try {
  await writeFile('.env.auth', Object.entries(values).map(([key, value]) => `${key}=${value}\n`).join(''), { flag: 'wx', mode: 0o600 });
  process.stdout.write('Created .env.auth for the localhost identity service.\n');
} catch (error) {
  if (!(error instanceof Error) || !('code' in error) || error.code !== 'EEXIST') throw error;
  process.stdout.write('Using the existing .env.auth.\n');
}
