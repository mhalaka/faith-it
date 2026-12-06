import Fastify, { LogController } from 'fastify';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import helmet from '@fastify/helmet';
import staticFiles from '@fastify/static';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import type { Pool } from 'pg';
import { ZodError } from 'zod';
import { safeAppDestination, shellPath } from '../shared/shell.ts';
import type { AuthConfig } from './auth/config.ts';
import { authentication } from './auth/http.ts';
import { AuthUnavailable } from './auth/sessions.ts';
import { databaseReady } from './database.ts';

type AppOptions = { pool: Pool; assets?: string; logger?: boolean; production?: boolean; authConfig?: AuthConfig | null };
const noStore = 'no-store';
const healthSchema = {
  type: 'object',
  required: ['status'],
  properties: { status: { type: 'string', enum: ['ok', 'ready', 'unavailable'] } },
  additionalProperties: false,
};

export async function buildApp({ pool, assets, logger = false, production = false, authConfig }: AppOptions) {
  const app = Fastify({ logger, logController: new LogController({ disableRequestLogging: true }), bodyLimit: 64 * 1024 });
  await app.register(helmet, {
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"],
        imgSrc: ["'self'"], connectSrc: ["'self'"], workerSrc: ["'self'"], objectSrc: ["'none'"],
        baseUri: ["'none'"], frameAncestors: ["'none'"], formAction: ["'self'"],
      },
    },
    strictTransportSecurity: production ? { maxAge: 31_536_000 } : false,
    referrerPolicy: { policy: 'no-referrer' },
  });
  await app.register(cookie);
  await app.register(rateLimit, { global: false });
  const auth = authConfig ? authentication(authConfig, pool) : null;

  app.setErrorHandler((error, _request, reply) => {
    reply.header('cache-control', noStore);
    if (error instanceof ZodError) return reply.code(400).send({ code: 'INVALID_INPUT' });
    if (error instanceof AuthUnavailable) return reply.code(503).send({ code: 'AUTH_UNAVAILABLE' });
    const code = error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : undefined;
    const status = typeof code === 'number' && code >= 400 && code < 500 ? code : 500;
    if (status === 500) app.log.error('An HTTP request failed');
    return reply.code(status).send({ code: status === 500 ? 'INTERNAL_ERROR' : status === 429 ? 'RATE_LIMITED' : 'INVALID_REQUEST' });
  });

  await app.register(async (api) => {
    api.addHook('onRequest', async (_request, reply) => { reply.header('cache-control', noStore); });
    api.get('/health', { schema: { response: { 200: healthSchema } } }, async () => ({ status: 'ok' }));
    api.get('/ready', { schema: { response: { 200: healthSchema, 503: healthSchema } } }, async (_request, reply) => {
      try {
        const [database, identity] = await Promise.all([databaseReady(pool), authConfig ? Promise.all([
          pool.query<{ ready: boolean }>("SELECT to_regclass('faith.account_sessions') IS NOT NULL AND to_regclass('faith.notifications_inbox') IS NOT NULL AS ready"),
          fetch(`${authConfig.issuer}/health`, { headers: { apikey: authConfig.publicKey }, signal: AbortSignal.timeout(3_000) }),
        ]).then(([schema, provider]) => !!schema.rows[0]?.ready && provider.ok) : true]);
        if (database && identity) return { status: 'ready' };
      } catch {
        api.log.warn('Application dependency readiness check failed');
      }
      return reply.code(503).send({ status: 'unavailable' });
    });
    if (auth) await api.register(auth.api);
    else api.get('/auth/options', async () => ({ configured: false, passkeys: false, providers: [] }));
    api.setNotFoundHandler((_request, reply) => reply.code(404).send({ code: 'NOT_FOUND' }));
  }, { prefix: '/api/v1' });

  if (auth) app.get('/auth/callback', auth.callback);

  if (assets) {
    const shell = () => readFile(join(assets, 'index.html'), 'utf8');
    app.get('/auth', async (_request, reply) => reply.header('cache-control', noStore).type('text/html').send(await shell()));
    for (const path of ['/app', '/app/*']) {
      app.get(path, async (request, reply) => {
        reply.header('cache-control', noStore);
        const session = await auth?.getSession(request);
        if (session?.scope !== 'full') {
          auth?.clearOfflineMarker(reply);
          const query = request.query as { lang?: string };
          const lang = query.lang === 'fr' || query.lang === 'ar' ? query.lang : 'en';
          const next = safeAppDestination(request.url);
          return reply.redirect(`/auth?view=${session?.scope ?? 'login'}&lang=${lang}${next && next !== '/app' ? `&next=${encodeURIComponent(next)}` : ''}`);
        }
        if (!shellPath(request.url.split('?')[0] ?? '')) return reply.code(404).send({ code: 'NOT_FOUND' });
        return reply.type('text/html').send(await shell());
      });
    }
    await app.register(staticFiles, {
      root: assets,
      index: 'index.html',
      cacheControl: false,
      allowedPath: (path) => path === '/' || path === '/fonts/LICENSES.txt' ||
        /^\/(index\.html|sw\.js|manifest\.webmanifest|assets\/[^/]+|icons\/[^/]+)$/.test(path),
      setHeaders: (reply, path) => {
        reply.header('cache-control', path.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }

  app.addHook('onClose', async () => { await pool.end(); });
  return app;
}
