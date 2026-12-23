import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('PWA build precaches only allowlisted static files and versions the entire shell', async () => {
  const dist = await mkdtemp(join(os.tmpdir(), 'mellow-pwa-test-'));
  const build = () => execFileSync(process.execPath, ['scripts/build-pwa.mjs', dist]);

  try {
    for (const path of ['_expo/static', 'assets', 'icons', 'rio', 'api']) {
      await mkdir(join(dist, path), { recursive: true });
    }
    for (const path of ['index.html', 'manifest.webmanifest', '_expo/static/app.js',
      'assets/quiet.wav', 'assets/ocean waves.mp3', 'icons/mellow-512.png',
      'rio/rio-7.3.1-mt.1.js', 'api/notes.js', '_expo/static/app.js.map', 'private.json']) {
      await writeFile(join(dist, path), path);
    }
    build();
    const first = await readFile(join(dist, 'sw.js'), 'utf8');
    const precache = first.split('\n').find((line) => line.startsWith('const PRECACHE_PATHS'));
    assert.ok(precache.includes('"_expo/static/app.js"'));
    assert.ok(precache.includes('"assets/ocean%20waves.mp3"'));
    assert.ok(precache.includes('"assets/quiet.wav"'));
    assert.ok(precache.includes('"manifest.webmanifest"'));
    assert.ok(precache.includes('"rio/rio-7.3.1-mt.1.js"'));
    assert.doesNotMatch(precache, /api\/notes|\.map|private\.json/);
    execFileSync(process.execPath, ['--check', join(dist, 'sw.js')]);

    await writeFile(join(dist, 'index.html'), 'new shell');
    build();
    const second = await readFile(join(dist, 'sw.js'), 'utf8');
    assert.notEqual(first.split('\n')[1], second.split('\n')[1]);
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
});
