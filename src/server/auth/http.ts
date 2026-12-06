import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { VerifyPasskeyAuthenticationParams, VerifyPasskeyRegistrationParams } from '@supabase/auth-js';
import type { Pool } from 'pg';
import { z } from 'zod';
import { accountSettings, email, otp, password, socialProviders } from '../../shared/account.ts';
import { catalogKey, daySchema, safeAppDestination, shellChanges } from '../../shared/shell.ts';
import { withAccount } from '../database.ts';
import { markInboxRead, readContent, readInbox, readShell, saveShellPreferences, searchContent, shellPreferences } from '../shell/store.ts';
import { profilePhoto, readAccount, sanitizePhoto, saveAccount, savePhoto, skipOnboarding } from './account.ts';
import type { AuthConfig } from './config.ts';
import { offlineGrant, seal, unseal } from './crypto.ts';
import { provider, providerSession, verifiedFactors } from './provider.ts';
import { AuthUnavailable, deviceLabel, sessions, type ActiveSession } from './sessions.ts';

const localeSchema = z.enum(['en', 'fr', 'ar']);
const nextSchema = z.string().max(768).optional();
const messageBody = z.object({ email, locale: localeSchema.default('en'), next: nextSchema });
const flowShape = z.object({ kind: z.enum(['register', 'magic', 'recovery', 'oauth']), locale: localeSchema,
  expires: z.number(), storage: z.record(z.string(), z.string()), next: z.string().nullable().optional() });
const webAuthnCredential = z.object({ id: z.string(), rawId: z.base64url(), type: z.literal('public-key'),
  clientExtensionResults: z.record(z.string(), z.json()), authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional() });
const assertion = z.object({ challengeId: z.uuid(), credential: webAuthnCredential.extend({
  response: z.object({ clientDataJSON: z.base64url(), authenticatorData: z.base64url(), signature: z.base64url(), userHandle: z.base64url().optional() }),
}) });
const attestation = z.object({ challengeId: z.uuid(), credential: webAuthnCredential.extend({
  response: z.object({ clientDataJSON: z.base64url(), attestationObject: z.base64url(),
    transports: z.array(z.string()).optional(), publicKey: z.base64url().optional(), publicKeyAlgorithm: z.number().optional(), authenticatorData: z.base64url().optional() }),
}) });
const factorBody = z.strictObject({ factorId: z.uuid(), code: otp });
const cookie = { path: '/', httpOnly: true, sameSite: 'lax' as const };

export function authentication(config: AuthConfig, pool: Pool) {
  const prefix = config.secureCookies ? '__Host-' : '';
  const sessionName = `${prefix}faith_session`;
  const flowName = `${prefix}faith_flow`;
  const signedOutName = `${prefix}faith_signed_out`;
  const offlineSessionName = `${prefix}faith_offline_session`;
  const cookieOptions = { ...cookie, secure: config.secureCookies };
  const store = sessions(pool, config);
  const allowedOrigins = new Set([config.origin, config.developmentOrigin]);
  const callbackUrl = `${config.origin}/auth/callback`;

  function clearOfflineMarker(reply: FastifyReply) {
    reply.clearCookie(offlineSessionName, { path: '/', secure: config.secureCookies });
  }

  function clear(reply: FastifyReply) {
    reply.clearCookie(sessionName, cookieOptions).clearCookie(flowName, cookieOptions)
      .clearCookie(signedOutName, { path: '/', secure: config.secureCookies })
      .clearCookie(offlineSessionName, { path: '/', secure: config.secureCookies });
  }

  async function getSession(request: FastifyRequest, pending = false) {
    if (request.cookies[signedOutName]) return null;
    return store.load(request.cookies[sessionName], pending);
  }

  function sessionReply(reply: FastifyReply, result: NonNullable<Awaited<ReturnType<typeof store.issue>>>) {
    reply.clearCookie(signedOutName, { path: '/', secure: config.secureCookies });
    reply.setCookie(sessionName, result.token, { ...cookieOptions, expires: result.expiresAt });
    if (result.scope === 'full') {
      reply.setCookie(offlineSessionName, result.id, { ...cookieOptions, httpOnly: false, expires: result.expiresAt });
    } else clearOfflineMarker(reply);
  }

  async function requireScope(request: FastifyRequest, reply: FastifyReply, scope: ActiveSession['scope'] = 'full', pending = false) {
    const active = await getSession(request, pending);
    if (!active || active.scope !== scope) { reply.code(401).send({ code: 'AUTH_REQUIRED' }); return null; }
    return active;
  }

  function recent(active: ActiveSession, reply: FastifyReply) {
    if (active.deletionPending || active.verifiedAt.getTime() >= Date.now() - 5 * 60_000) return true;
    reply.code(403).send({ code: 'RECENT_LOGIN_REQUIRED' });
    return false;
  }

  function setFlow(reply: FastifyReply, kind: z.infer<typeof flowShape>['kind'], locale: z.infer<typeof localeSchema>, storage: Map<string, string>, next?: string) {
    const pending = { kind, locale, expires: Date.now() + 15 * 60_000, storage: Object.fromEntries(storage), next: safeAppDestination(next) };
    reply.setCookie(flowName, seal(pending, config.sessionKey, flowName).toString('base64url'), { ...cookieOptions, maxAge: 900 });
  }

  function authPath(view: string, locale: string) { return `/auth?view=${view}&lang=${locale}`; }

  async function callback(request: FastifyRequest, reply: FastifyReply) {
    reply.header('cache-control', 'no-store').clearCookie(flowName, cookieOptions);
    let language = 'en';
    try {
      const raw = request.cookies[flowName];
      const query = z.object({ code: z.string().max(2048) }).safeParse(request.query);
      if (!raw || !query.success) return reply.redirect(authPath('link-error', language));
      const flow = flowShape.parse(unseal(Buffer.from(raw, 'base64url'), config.sessionKey, flowName));
      language = flow.locale;
      if (flow.expires < Date.now()) return reply.redirect(authPath('link-error', language));
      const { data, error } = await provider(config, new Map(Object.entries(flow.storage))).exchangeCodeForSession(query.data.code);
      if (error || !data.session) return reply.redirect(authPath('link-error', language));
      const active = await store.issue(data.session, deviceLabel(request.headers['user-agent']), flow.kind === 'recovery');
      if (!active) return reply.redirect(authPath('link-error', language));
      sessionReply(reply, active);
      const next = safeAppDestination(flow.next);
      if (active.scope === 'full') return reply.redirect(`${next ?? '/app'}${next?.includes('?') ? '&' : '?'}lang=${language}`);
      return reply.redirect(`${authPath(active.scope, language)}${next ? `&next=${encodeURIComponent(next)}` : ''}`);
    } catch {
      return reply.redirect(authPath('link-error', language));
    }
  }

  async function api(app: FastifyInstance) {
    app.addHook('onRequest', async (request, reply) => {
      if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return;
      if (!request.headers.origin || !allowedOrigins.has(request.headers.origin)) {
        return reply.code(403).send({ code: 'ORIGIN_REQUIRED' });
      }
    });
    const limited = { config: { rateLimit: { max: 40, timeWindow: '1 minute' } } };

    app.get('/auth/options', async () => ({ configured: true, passkeys: config.passkeys, providers: config.providers }));
    app.get('/auth/session', async (request) => {
      const active = await getSession(request, true);
      return { state: active?.deletionPending ? 'deletion' : active?.scope ?? 'anonymous' };
    });

    app.post('/auth/login', limited, async (request, reply) => {
      const input = z.object({ email, password: z.string().min(1).max(128) }).parse(request.body);
      const { data, error } = await provider(config).signInWithPassword(input);
      if (error?.status && error.status >= 500) throw new AuthUnavailable('Identity provider unavailable');
      if (error || !data.session) return reply.code(401).send({ code: error?.code === 'email_not_confirmed' ? 'EMAIL_UNVERIFIED' : 'INVALID_LOGIN' });
      const result = await store.issue(data.session, deviceLabel(request.headers['user-agent']));
      if (!result) return reply.code(401).send({ code: 'INVALID_LOGIN' });
      sessionReply(reply, result);
      return { state: result.scope };
    });

    app.post('/auth/register', limited, async (request, reply) => {
      const input = messageBody.extend({ password }).parse(request.body);
      const storage = new Map<string, string>();
      const result = await provider(config, storage).signUp({ email: input.email, password: input.password, options: { emailRedirectTo: callbackUrl } });
      if (result.error && !['user_already_exists', 'email_exists'].includes(result.error.code ?? '')) {
        const status = result.error.status ?? 503;
        return reply.code(status === 429 ? 429 : status >= 500 ? 503 : 400).send({ code: 'EMAIL_REQUEST_FAILED' });
      }
      setFlow(reply, 'register', input.locale, storage, input.next);
      return reply.code(202).send({ status: 'check-email' });
    });

    for (const kind of ['magic', 'recovery'] as const) {
      app.post(`/auth/${kind}`, limited, async (request, reply) => {
        const input = messageBody.parse(request.body);
        const storage = new Map<string, string>();
        const client = provider(config, storage);
        const result = kind === 'magic' ? await client.signInWithOtp({ email: input.email,
          options: { emailRedirectTo: callbackUrl, shouldCreateUser: false } }) :
          await client.resetPasswordForEmail(input.email, { redirectTo: callbackUrl });
        const status = result.error?.status ?? 0;
        if (status === 429 || status >= 500) {
          return reply.code(status === 429 ? 429 : 503).send({ code: 'EMAIL_REQUEST_FAILED' });
        }
        setFlow(reply, kind, input.locale, storage, input.next);
        return reply.code(202).send({ status: 'check-email' });
      });
    }

    app.post('/auth/oauth', limited, async (request, reply) => {
      const input = z.object({ provider: z.enum(socialProviders), locale: localeSchema.default('en'), next: nextSchema }).parse(request.body);
      if (!config.providers.includes(input.provider)) return reply.code(404).send({ code: 'PROVIDER_DISABLED' });
      const storage = new Map<string, string>();
      const result = await provider(config, storage).signInWithOAuth({ provider: input.provider, options: {
        redirectTo: callbackUrl, skipBrowserRedirect: true, scopes: input.provider === 'azure' ? 'email' : undefined,
      } });
      if (result.error || !result.data.url) throw new AuthUnavailable('Provider unavailable');
      setFlow(reply, 'oauth', input.locale, storage, input.next);
      return { url: result.data.url };
    });

    app.post('/auth/mfa', limited, async (request, reply) => {
      const active = await requireScope(request, reply, 'mfa');
      if (!active) return;
      const input = z.object({ code: otp }).parse(request.body);
      if (!active.access.factor) return reply.code(401).send({ code: 'AUTH_REQUIRED' });
      const client = await providerSession(config, active.access);
      const result = await client.mfa.challengeAndVerify({ factorId: active.access.factor, code: input.code });
      if (result.error) return reply.code(400).send({ code: 'INVALID_CODE' });
      const elevated = await client.getSession();
      const next = elevated.data.session && await store.issue(elevated.data.session, active.deviceLabel, active.access.recovery);
      if (!next || next.scope === 'mfa') return reply.code(401).send({ code: 'AUTH_REQUIRED' });
      sessionReply(reply, next);
      return { state: next.scope };
    });

    app.post('/auth/password', limited, async (request, reply) => {
      const active = await requireScope(request, reply, 'recovery');
      if (!active) return;
      const input = z.object({ password }).parse(request.body);
      const client = await providerSession(config, active.access);
      const result = await client.updateUser(input);
      if (result.error) return reply.code(400).send({ code: 'PASSWORD_UPDATE_FAILED' });
      await client.signOut({ scope: 'global' }).catch(() => undefined);
      await store.revokeOthers(active.ownerId, active.id);
      await store.revoke(active.ownerId, active.id);
      clear(reply);
      return reply.code(204).send();
    });

    app.post('/auth/logout', async (request, reply) => {
      await store.revokeToken(request.cookies[sessionName]);
      clear(reply);
      return reply.code(204).send();
    });

    if (config.passkeys) {
      app.post('/auth/passkey/start', limited, async (_request, reply) => {
        const result = await provider(config).passkey.startAuthentication();
        if (result.error) return reply.code(400).send({ code: 'PASSKEY_FAILED' });
        return result.data;
      });
      app.post('/auth/passkey/verify', limited, async (request, reply) => {
        const input = assertion.parse(request.body) as VerifyPasskeyAuthenticationParams;
        const result = await provider(config).passkey.verifyAuthentication(input);
        if (result.error || !result.data.session) return reply.code(401).send({ code: 'PASSKEY_FAILED' });
        const entered = await store.issue(result.data.session, deviceLabel(request.headers['user-agent']));
        if (!entered) return reply.code(401).send({ code: 'PASSKEY_FAILED' });
        sessionReply(reply, entered);
        return { state: entered.scope };
      });
    }

    app.get('/shell', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const { lang, day } = z.object({ lang: localeSchema, day: daySchema }).parse(request.query);
      return readShell(pool, active.ownerId, lang, day);
    });
    app.patch('/shell/preferences', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      await saveShellPreferences(pool, active.ownerId, shellChanges.parse(request.body));
      return reply.code(204).send();
    });
    app.get('/shell/search', limited, async (request, reply) => {
      if (!await requireScope(request, reply)) return;
      const { lang, q } = z.object({ lang: localeSchema, q: z.string().trim().min(2).max(120) }).parse(request.query);
      return searchContent(pool, lang, q);
    });
    app.get('/shell/content/:kind/:slug', async (request, reply) => {
      if (!await requireScope(request, reply)) return;
      const { kind, slug } = catalogKey.parse(request.params);
      const { lang } = z.object({ lang: localeSchema }).parse(request.query);
      const content = await readContent(pool, kind, slug, lang);
      return content ?? reply.code(404).send({ code: 'NOT_FOUND' });
    });
    app.get('/shell/notifications', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      return withAccount(pool, active.ownerId, (db) => readInbox(db, active.ownerId));
    });
    app.patch('/shell/notifications/:id', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const { id } = z.object({ id: z.uuid() }).parse(request.params);
      return await markInboxRead(pool, active.ownerId, id) ?? reply.code(404).send({ code: 'NOT_FOUND' });
    });

    app.get('/account', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const language = localeSchema.catch('en').parse((request.query as { lang?: string })?.lang);
      const account = await readAccount(pool, active.ownerId, language);
      if (!account) return reply.code(401).send({ code: 'AUTH_REQUIRED' });
      return { ...account, email: active.access.email, canDelete: !!config.adminKey, deletionPending: false,
        offline: offlineGrant(config.signingKey, config.origin, active.ownerId, active.id, active.expiresAt.getTime()) };
    });
    app.put('/account', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const input = z.strictObject({ settings: accountSettings, completeOnboarding: z.boolean().default(false) }).parse(request.body);
      await saveAccount(pool, active.ownerId, input.settings, input.completeOnboarding);
      return reply.code(204).send();
    });
    app.post('/account/onboarding/skip', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const { language } = z.object({ language: localeSchema }).parse(request.body);
      await skipOnboarding(pool, active.ownerId, language);
      return reply.code(204).send();
    });
    app.get('/account/photo', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const image = await profilePhoto(pool, active.ownerId);
      if (!image) return reply.code(404).send({ code: 'NOT_FOUND' });
      return reply.type('image/webp').send(image);
    });
    app.put('/account/photo', { bodyLimit: 360 * 1024 }, async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const { photo } = z.object({ photo: z.base64().max(350_000) }).parse(request.body);
      const image = await sanitizePhoto(photo);
      if (!image) return reply.code(400).send({ code: 'INVALID_PHOTO' });
      await savePhoto(pool, active.ownerId, image);
      return reply.code(204).send();
    });
    app.delete('/account/photo', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      await savePhoto(pool, active.ownerId, null);
      return reply.code(204).send();
    });

    app.get('/account/devices', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      return store.list(active);
    });
    app.delete('/account/devices/:id', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const { id } = z.object({ id: z.uuid() }).parse(request.params);
      await store.revoke(active.ownerId, id);
      if (id === active.id) clear(reply);
      return reply.code(204).send();
    });

    app.get('/account/security', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const client = await providerSession(config, active.access);
      const identity = await client.getUser(active.access.access_token);
      if (identity.error || !identity.data.user) throw new AuthUnavailable();
      const factors = verifiedFactors(identity.data.user).map(({ id, friendly_name }) => ({ id, name: friendly_name ?? 'TOTP' }));
      const devicePasskeys = config.passkeys ? await client.passkey.list() : null;
      return { factors, passkeys: devicePasskeys?.data?.map(({ id, friendly_name }) => ({ id, name: friendly_name })) ?? [],
        passkeysEnabled: config.passkeys && !devicePasskeys?.error };
    });
    app.post('/account/mfa/start', limited, async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active || !recent(active, reply)) return;
      const client = await providerSession(config, active.access);
      const result = await client.mfa.enroll({ factorType: 'totp' });
      if (result.error || result.data.type !== 'totp') return reply.code(400).send({ code: 'MFA_SETUP_FAILED' });
      return { factorId: result.data.id, secret: result.data.totp.secret };
    });
    app.post('/account/mfa/verify', limited, async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active || !recent(active, reply)) return;
      const client = await providerSession(config, active.access);
      const result = await client.mfa.challengeAndVerify(factorBody.parse(request.body));
      if (result.error) return reply.code(400).send({ code: 'INVALID_CODE' });
      const updated = await client.getSession();
      const next = updated.data.session && await store.issue(updated.data.session, active.deviceLabel);
      if (!next || next.scope !== 'full') return reply.code(401).send({ code: 'AUTH_REQUIRED' });
      sessionReply(reply, next);
      await store.revokeOthers(active.ownerId, active.id);
      await client.signOut({ scope: 'others' }).catch(() => undefined);
      return reply.code(204).send();
    });
    app.delete('/account/mfa/:id', limited, async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active || !recent(active, reply)) return;
      const { id } = z.object({ id: z.uuid() }).parse(request.params);
      const client = await providerSession(config, active.access);
      const result = await client.mfa.unenroll({ factorId: id });
      if (result.error) return reply.code(400).send({ code: 'MFA_SETUP_FAILED' });
      return reply.code(204).send();
    });

    if (config.passkeys) {
      app.post('/account/passkey/start', limited, async (request, reply) => {
        const active = await requireScope(request, reply);
        if (!active || !recent(active, reply)) return;
        const client = await providerSession(config, active.access);
        const result = await client.passkey.startRegistration();
        if (result.error) return reply.code(400).send({ code: 'PASSKEY_FAILED' });
        return result.data;
      });
      app.post('/account/passkey/verify', limited, async (request, reply) => {
        const active = await requireScope(request, reply);
        if (!active || !recent(active, reply)) return;
        const client = await providerSession(config, active.access);
        const result = await client.passkey.verifyRegistration(attestation.parse(request.body) as VerifyPasskeyRegistrationParams);
        if (result.error) return reply.code(400).send({ code: 'PASSKEY_FAILED' });
        return reply.code(204).send();
      });
      app.delete('/account/passkey/:id', limited, async (request, reply) => {
        const active = await requireScope(request, reply);
        if (!active || !recent(active, reply)) return;
        const { id } = z.object({ id: z.uuid() }).parse(request.params);
        const client = await providerSession(config, active.access);
        const result = await client.passkey.delete({ passkeyId: id });
        if (result.error) return reply.code(400).send({ code: 'PASSKEY_FAILED' });
        return reply.code(204).send();
      });
    }

    app.get('/account/export', async (request, reply) => {
      const active = await requireScope(request, reply);
      if (!active) return;
      const [account, photo, devices, layout, notifications] = await Promise.all([
        readAccount(pool, active.ownerId), profilePhoto(pool, active.ownerId), store.list(active),
        withAccount(pool, active.ownerId, (db) => shellPreferences(db, active.ownerId)),
        withAccount(pool, active.ownerId, (db) => readInbox(db, active.ownerId)),
      ]);
      return reply.header('content-disposition', 'attachment; filename="faith-it-account.json"').send({
        version: 1, exportedAt: new Date().toISOString(), email: active.access.email, account, devices, layout, notifications,
        photo: photo ? { type: 'image/webp', base64: photo.toString('base64') } : null,
      });
    });
    app.post('/account/delete', limited, async (request, reply) => {
      const active = await requireScope(request, reply, 'full', true);
      if (!active || !recent(active, reply)) return;
      z.strictObject({ confirm: z.literal(true) }).parse(request.body);
      if (!config.adminKey) return reply.code(503).send({ code: 'DELETION_UNAVAILABLE' });
      await withAccount(pool, active.ownerId, (db) => db.query('SELECT faith.lock_account_for_deletion()'));
      const result = await provider(config, undefined, true).admin.deleteUser(active.access.subject);
      if (result.error && result.error.status !== 404) return reply.code(503).send({ code: 'DELETION_PENDING' });
      await withAccount(pool, active.ownerId, (db) => db.query('SELECT faith.finish_account_deletion()'));
      clear(reply);
      return reply.code(204).send();
    });
  }

  return { api, callback, getSession, clearOfflineMarker };
}
