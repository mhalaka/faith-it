import { features, featurePath } from '../src/shared/shell.ts';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../dist/public/', import.meta.url);
const bundles = (await readdir(new URL('assets/', root))).sort().map((name) => `/assets/${name}`);
const publicPaths = [
  '/index.html', '/manifest.webmanifest', '/icons/cross.svg', '/icons/icon-192.png', '/icons/icon-512.png',
  '/fonts/LICENSES.txt', ...bundles,
];
const template = await readFile(new URL('./worker.js', import.meta.url), 'utf8');
const hash = createHash('sha256').update(template);
for (const path of publicPaths) hash.update(path).update(await readFile(new URL(path.slice(1), root)));
const config = `const shell = ${JSON.stringify({ cache: `faith-it-shell-${hash.digest('hex').slice(0, 24)}`, paths: publicPaths, appPaths: [...features.map(featurePath), '/app/onboarding', '/app/profile', '/app/settings', '/app/customize', '/app/search', '/app/notifications'] })};`;
await writeFile(new URL('sw.js', root), `${config}\n${template}`);
