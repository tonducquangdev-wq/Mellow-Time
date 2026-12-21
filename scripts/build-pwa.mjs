import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const dist = process.argv[2] ?? 'dist';
const files = [];

async function collect(directory) {
  for (const item of await readdir(join(dist, directory), { withFileTypes: true })) {
    const path = `${directory}/${item.name}`;
    if (item.isDirectory()) await collect(path);
    else if (/\.(?:js|css|png|jpe?g|webp|avif|gif|svg|ico|ttf|otf|woff2?|mp3|wav)$/i.test(path)) files.push(path);
  }
}

for (const directory of ['_expo', 'assets', 'icons', 'rio']) await collect(directory);
files.push('manifest.webmanifest');
files.sort();

const worker = await readFile(new URL('./pwa-worker.mjs', import.meta.url), 'utf8');
const digest = createHash('sha256').update(worker);
for (const path of ['index.html', ...files]) {
  digest.update(path).update(await readFile(join(dist, path)));
}
const version = digest.digest('hex').slice(0, 20);
const paths = files.map((path) => path.split('/').map(encodeURIComponent).join('/'));

await writeFile(join(dist, 'sw.js'),
  `const CACHE_PREFIX = 'mellowtime-pwa:' + new URL(self.registration.scope).pathname + ':';\n` +
  `const CACHE_NAME = CACHE_PREFIX + '${version}';\n` +
  `const PRECACHE_PATHS = ${JSON.stringify(paths)};\n` + worker);

console.log(`Mellow Time offline shell: ${paths.length + 1} files (version ${version})`);
