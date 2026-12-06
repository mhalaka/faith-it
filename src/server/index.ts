import { fileURLToPath } from 'node:url';
import { buildApp } from './app.ts';
import { readAuthConfig } from './auth/config.ts';
import { readConfig } from './config.ts';
import { createPool } from './database.ts';

try {
  const config = readConfig('runtime');
  const assets = config.production || import.meta.url.endsWith('.js')
    ? fileURLToPath(new URL('../../public/', import.meta.url)) : undefined;
  const authConfig = readAuthConfig(config.production);
  const app = await buildApp({ pool: createPool(config.database), assets, logger: true, production: config.production, authConfig });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => { void app.close().catch(() => { process.exitCode = 1; }); });
  }
  try {
    await app.listen({ host: config.host, port: config.port });
  } catch {
    await app.close();
    throw new Error('Faith It could not bind the HTTP listener');
  }
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : 'Faith It failed to start'}\n`);
  process.exitCode = 1;
}
