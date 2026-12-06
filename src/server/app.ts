import Fastify, { LogController } from 'fastify';
import helmet from '@fastify/helmet';
import staticFiles from '@fastify/static';
import type { Pool } from 'pg';
import { databaseReady } from './database.ts';

type AppOptions = { pool: Pool; assets?: string; logger?: boolean; production?: boolean };
const noStore = 'no-store';
const healthSchema = {
  type: 'object',
  required: ['status'],
  properties: { status: { type: 'string', enum: ['ok', 'ready', 'unavailable'] } },
  additionalProperties: false,
};

export async function buildApp({ pool, assets, logger = false, production = false }: AppOptions) {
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

  await app.register(async (api) => {
    api.addHook('onRequest', async (_request, reply) => { reply.header('cache-control', noStore); });
    api.get('/health', { schema: { response: { 200: healthSchema } } }, async () => ({ status: 'ok' }));
    api.get('/ready', { schema: { response: { 200: healthSchema, 503: healthSchema } } }, async (_request, reply) => {
      try {
        if (await databaseReady(pool)) return { status: 'ready' };
      } catch {
        api.log.warn('Database readiness check failed');
      }
      return reply.code(503).send({ status: 'unavailable' });
    });
    api.setNotFoundHandler((_request, reply) => reply.code(404).send({ code: 'NOT_FOUND' }));
  }, { prefix: '/api/v1' });

  app.setErrorHandler((error, _request, reply) => {
    const code = error && typeof error === 'object' && 'statusCode' in error ? error.statusCode : undefined;
    const status = typeof code === 'number' && code >= 400 && code < 500 ? code : 500;
    if (status === 500) app.log.error('An HTTP request failed');
    return reply.header('cache-control', noStore).code(status).send({ code: status === 500 ? 'INTERNAL_ERROR' : 'INVALID_REQUEST' });
  });

  if (assets) {
    await app.register(staticFiles, {
      root: assets,
      index: 'index.html',
      cacheControl: false,
      allowedPath: (path) => path === '/' || /^\/(index\.html|sw\.js|manifest\.webmanifest|assets\/[^/]+|icons\/[^/]+)$/.test(path),
      setHeaders: (reply, path) => {
        reply.header('cache-control', path.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
      },
    });
  }

  app.addHook('onClose', async () => { await pool.end(); });
  return app;
}
