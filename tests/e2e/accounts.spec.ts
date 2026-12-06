import { createHash, createHmac, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { readConfig } from '../../src/server/config.ts';
import { createPool } from '../../src/server/database.ts';
import type { Account } from '../../src/shared/account.ts';

const origin = 'http://localhost:3099';
const mailpit = 'http://127.0.0.1:54324';
const headers = { Origin: origin };
const initialPassword = 'Test-only long account passphrase';
test.use({ baseURL: origin });

function address() { return `faith-${randomUUID()}@example.test`; }

async function emailLink(recipient: string, kind: string) {
  let link: string | undefined;
  await expect.poll(async () => {
    const response = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:${recipient}`)}`);
    const data = await response.json() as { messages?: { ID: string }[] };
    for (const message of data.messages ?? []) {
      const raw = await fetch(`${mailpit}/api/v1/message/${message.ID}`);
      const body = await raw.json() as { HTML: string; Text: string };
      const links = `${body.HTML}\n${body.Text}`.replaceAll('&amp;', '&').match(/https?:\/\/[^\s<>"']+/g) ?? [];
      link = links.find((item) => {
        const url = URL.parse(item);
        return url?.origin === 'http://127.0.0.1:54321' && url.pathname === '/verify' && url.searchParams.get('type') === kind;
      });
      if (link) return true;
    }
    return false;
  }, { timeout: 12_000 }).toBe(true);
  return link!;
}

async function register(page: Page, email: string) {
  await page.goto('/auth?view=register&lang=en');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('New password').fill(initialPassword);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByText(/check your email and open the link/)).toBeVisible();
  const denied = await page.request.post('/api/v1/auth/login', { headers, data: { email, password: initialPassword } });
  expect(denied.status()).toBe(401);
  expect(await denied.json()).toEqual({ code: 'EMAIL_UNVERIFIED' });
  await page.goto(await emailLink(email, 'signup'));
  await expect(page.getByRole('heading', { name: 'Make Faith It yours' })).toBeVisible();
}

async function skip(page: Page) {
  await page.getByRole('button', { name: 'Skip setup' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();
}

async function signIn(page: Page, email: string, password = initialPassword) {
  await page.goto('/auth?view=login&lang=en');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Open Faith It' })).toBeVisible();
  expect((await page.request.get('/api/v1/account')).status()).toBe(401);
}

test('verification, French/Arabic onboarding, photo, export and account isolation', async ({ page, browser }) => {
  expect((await page.request.get('/api/v1/account')).status()).toBe(401);
  expect((await page.request.post('/api/v1/auth/login', { data: {} })).status()).toBe(403);
  await page.goto('/app');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  const email = address();
  await register(page, email);

  await page.getByRole('link', { name: 'Français' }).click();
  await expect(page.getByRole('heading', { name: 'Personnaliser Faith It' })).toBeVisible();
  await page.getByLabel('Nom d’affichage').fill('Camille');
  await page.getByLabel('Saint patron (facultatif)').fill('Saint Marc');
  await page.getByLabel('Église habituelle (facultatif)').fill('Saint-Marc');
  await page.getByLabel('Langue préférée').selectOption('ar');
  await page.getByLabel('Traduction biblique préférée').selectOption('vandyke');
  await page.getByLabel('Lecture biblique').check();
  await page.getByRole('main').getByLabel('Thème de couleurs').selectOption('dark');
  await page.getByLabel('Rappels spirituels').check();
  await expect(page.getByLabel('Demandes de contact')).toBeDisabled();
  await page.getByRole('button', { name: 'Terminer la configuration' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('heading', { name: 'مرحبًا بك في Faith It' })).toBeVisible();

  await page.goto('/app/profile?lang=en');
  await page.getByLabel('Display name').fill('Camille Reader');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect.poll(async () => ((await (await page.request.get('/api/v1/account')).json()) as Account).settings.displayName).toBe('Camille Reader');
  const photo = await readFile('src/web/public/icons/icon-192.png');
  expect((await page.request.put('/api/v1/account/photo', { headers, data: { photo: Buffer.from('<svg/>').toString('base64') } })).status()).toBe(400);
  expect((await page.request.put('/api/v1/account/photo', { headers, data: { photo: photo.toString('base64') } })).status()).toBe(204);
  const exported = await page.request.get('/api/v1/account/export');
  expect(exported.status()).toBe(200);
  const archive = await exported.json();
  expect(archive.account.settings).toMatchObject({ displayName: 'Camille Reader', language: 'ar', translation: 'vandyke', visibility: 'private', friendRequests: 'none' });
  expect(archive.photo.type).toBe('image/webp');
  expect(JSON.stringify(archive)).not.toMatch(/refresh_token|sealed_credentials|token_hash/);

  const independent = await browser.newContext({ baseURL: origin });
  try {
    const other = await independent.newPage();
    await register(other, address());
    await skip(other);
    const otherAccount = await (await other.request.get('/api/v1/account')).json() as Account;
    expect(otherAccount.settings.displayName).toBe('');
    expect(otherAccount.hasPhoto).toBe(false);
    expect((await other.request.get('/api/v1/account/photo')).status()).toBe(404);
    const attempts = { ...otherAccount.settings, displayName: 'Other user', ageBand: 'teen', visibility: 'connections', friendRequests: 'connections', notifications: { reminders: true, community: true } };
    expect((await other.request.put('/api/v1/account', { headers, data: { settings: attempts } })).status()).toBe(204);
    expect((await (await other.request.get('/api/v1/account')).json()).settings).toMatchObject({ ageBand: 'teen', visibility: 'private', friendRequests: 'none', notifications: { reminders: true, community: false } });
    expect((await (await page.request.get('/api/v1/account')).json()).settings.displayName).toBe('Camille Reader');
  } finally { await independent.close(); }
});

test('passwordless sign-in, scoped recovery, password change and deletion', async ({ page }) => {
  const email = address();
  await register(page, email);
  await skip(page);
  await signOut(page);
  await page.goto('/auth?view=magic&lang=en');
  await page.getByLabel('Email address').fill(email);
  await page.getByRole('button', { name: 'Send email link' }).click();
  await expect(page.getByText(/check your email and open the link/)).toBeVisible();
  await page.goto(await emailLink(email, 'magiclink'));
  await expect(page.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();
  await signOut(page);

  await page.goto('/auth?view=forgot&lang=en');
  await page.getByLabel('Email address').fill(email);
  await expect(async () => {
    const response = page.waitForResponse((result) => result.url().endsWith('/api/v1/auth/recovery'));
    await page.getByRole('button', { name: 'Send email link' }).click();
    expect((await response).status()).toBe(202);
  }).toPass({ intervals: [1100], timeout: 5000 });
  await expect(page.getByText(/check your email and open the link/)).toBeVisible();
  await page.goto(await emailLink(email, 'recovery'));
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  expect((await page.request.get('/api/v1/account')).status()).toBe(401);
  const changed = 'New password only for integration tests';
  await page.getByLabel('New password').fill(changed);
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  expect((await page.request.post('/api/v1/auth/login', { headers, data: { email, password: initialPassword } })).status()).toBe(401);
  await signIn(page, email, changed);
  await expect(page.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();
  await page.goto('/app/settings?lang=en');
  await page.getByRole('button', { name: 'Delete account', exact: true }).click();
  await page.getByRole('button', { name: 'Permanently delete my account' }).click();
  await expect(page.getByText('Your account was deleted.')).toBeVisible();
  expect((await page.request.get('/api/v1/account')).status()).toBe(401);
  expect((await page.request.post('/api/v1/auth/login', { headers, data: { email, password: changed } })).status()).toBe(401);
});

test('connected-device revocation, provider refresh, expiration, and offline authorization', async ({ page, browser, context }) => {
  const email = address();
  await register(page, email);
  await skip(page);
  const other = await browser.newContext({ baseURL: origin });
  try {
    const second = await other.newPage();
    await signIn(second, email);
    await expect(second.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();
    const { id } = (await (await page.request.get('/api/v1/account/devices')).json()).find((item: { current: boolean }) => !item.current);
    expect((await page.request.delete(`/api/v1/account/devices/${id}`, { headers })).status()).toBe(204);
    expect((await second.request.get('/api/v1/account')).status()).toBe(401);
  } finally { await other.close(); }

  const cookie = (await context.cookies()).find((item) => item.name === 'faith_session');
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe('Lax');
  process.loadEnvFile('.env');
  const config = readConfig('migration');
  expect(config.database.ssl).toBe(false);
  const pool = createPool(config.database);
  const digest = createHash('sha256').update(cookie!.value).digest();
  try {
    const before = await pool.query<{ sealed_credentials: Buffer }>('SELECT sealed_credentials FROM faith.account_sessions WHERE token_hash = $1', [digest]);
    await pool.query('UPDATE faith.account_sessions SET access_expires_at = now() WHERE token_hash = $1', [digest]);
    expect((await page.request.get('/api/v1/account')).status()).toBe(200);
    const after = await pool.query<{ sealed_credentials: Buffer }>('SELECT sealed_credentials FROM faith.account_sessions WHERE token_hash = $1', [digest]);
    expect(after.rows[0]?.sealed_credentials.equals(before.rows[0]!.sealed_credentials)).toBe(false);

    await page.goto('/app?lang=en');
    await expect(page.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).some((item) => item.name === 'faith-it-offline-access-v1'))).toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Offline access' })).toBeVisible();
    await expect(page.getByText(/This device can open Faith It offline/)).toBeVisible();
    await expect(page.getByText(email)).toBeHidden();
    await Promise.all([
      page.waitForResponse((response) => new URL(response.url()).pathname === '/api/v1/account' && response.ok()),
      context.setOffline(false),
    ]);
    await expect(page.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();

    await pool.query('UPDATE faith.account_sessions SET expires_at = now() - interval \'1 second\' WHERE token_hash = $1', [digest]);
    expect((await page.request.get('/api/v1/account')).status()).toBe(401);
    await page.goto('/app');
    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await context.setOffline(true);
    await page.goto('/app?lang=en');
    await expect(page.getByText('Sign in online to enable offline access on this device.')).toBeVisible();
  } finally {
    await context.setOffline(false);
    await pool.end();
  }
});

function totp(secret: string, offset: number) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const letter of secret.replace(/=+$/, '')) bits += alphabet.indexOf(letter).toString(2).padStart(5, '0');
  const bytes = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)));
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000) + offset));
  const value = createHmac('sha1', bytes).update(step).digest();
  return ((value.readUInt32BE(value[value.length - 1]! & 15) & 0x7fffffff) % 1_000_000).toString().padStart(6, '0');
}

test('authenticator TOTP enrollment enforces the second factor on the next sign-in', async ({ page }) => {
  const email = address();
  await register(page, email);
  await skip(page);
  const started = await page.request.post('/api/v1/account/mfa/start', { headers });
  expect(started.status()).toBe(200);
  const { secret, factorId } = await started.json() as { secret: string; factorId: string };
  expect((await page.request.post('/api/v1/account/mfa/verify', { headers, data: { factorId, code: totp(secret, -1) } })).status()).toBe(204);
  await signOut(page);
  await signIn(page, email);
  await expect(page.getByRole('heading', { name: 'Authenticator app' })).toBeVisible();
  expect((await page.request.get('/api/v1/account')).status()).toBe(401);
  await page.getByLabel('Six-digit code').fill(totp(secret, 0));
  await page.getByRole('button', { name: 'Verify' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();
});

test('a real WebAuthn ceremony signs in through the configured passkey provider', async ({ page, context }) => {
  const keychain = await context.newCDPSession(page);
  await keychain.send('WebAuthn.enable');
  await keychain.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true,
    hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } });
  await register(page, address());
  await skip(page);
  await page.goto('/app/settings?lang=en');
  await page.getByRole('button', { name: 'Add a passkey' }).click();
  await expect(page.getByText('Sign in with a passkey', { exact: true })).toBeVisible();
  await signOut(page);
  await page.goto('/auth?lang=en');
  await page.getByRole('button', { name: 'Sign in with a passkey' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome to Faith It' })).toBeVisible();
});
