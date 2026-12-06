import { readFileSync } from 'node:fs';
import { z } from 'zod';

const environment = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_TLS: z.enum(['verify-full', 'disable']).default('verify-full'),
  DATABASE_CA_FILE: z.string().min(1).optional(),
});

const databaseVariables = {
  runtime: 'DATABASE_URL',
  migration: 'MIGRATION_DATABASE_URL',
  content: 'CONTENT_DATABASE_URL',
} as const;

const databaseUrl = z.url({ protocol: /^postgres(ql)?$/ }).refine((value) => {
  const url = URL.parse(value);
  return !!url && Boolean(url.hostname && url.username && url.pathname.length > 1) && !url.search && !url.hash;
});

export function readConfig(role: keyof typeof databaseVariables, input: NodeJS.ProcessEnv = process.env) {
  const parsed = environment.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid environment settings: ${parsed.error.issues.map(({ path }) => path.join('.')).join(', ')}`);
  }
  const env = parsed.data;
  const variable = databaseVariables[role];
  const connection = databaseUrl.safeParse(input[variable]);
  if (!connection.success) throw new Error(`${variable} must be a PostgreSQL URL without query or fragment settings`);

  if (env.DATABASE_TLS === 'disable') {
    const local = ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(connection.data).hostname);
    if (env.NODE_ENV === 'production' || !local || env.DATABASE_CA_FILE) {
      throw new Error('DATABASE_TLS=disable is available only for a local development database');
    }
  }

  let certificate: string | undefined;
  if (env.DATABASE_CA_FILE) {
    try {
      certificate = readFileSync(env.DATABASE_CA_FILE, 'utf8');
      if (!certificate.includes('-----BEGIN CERTIFICATE-----')) throw new Error('Missing PEM certificate');
    } catch {
      throw new Error('DATABASE_CA_FILE must point to a readable PEM certificate');
    }
  }

  return {
    host: env.HOST,
    port: env.PORT,
    production: env.NODE_ENV === 'production',
    database: {
      connectionString: connection.data,
      ssl: env.DATABASE_TLS === 'disable' ? false : { rejectUnauthorized: true, ca: certificate },
    },
  };
}
