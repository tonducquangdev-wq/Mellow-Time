/* The build script prepends the cache name and exact exported file list. */
const worker = globalThis;
const scope = new URL(worker.registration.scope);
const home = scope.href;
const assets = new Set(PRECACHE_PATHS.map((path) => new URL(path, scope).href));

worker.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      // No credentialed content and no dynamic or cross-origin requests are cached.
      await cache.addAll([home, ...assets].map((url) => new Request(url, {
        cache: 'reload',
        credentials: 'omit',
        mode: 'same-origin',
      })));
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    }
  })());
  // Do not call skipWaiting: open timers stay on their current app version.
});

worker.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
    .map((key) => caches.delete(key)))));
});

async function getHome(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(CACHE_NAME);
    return (await cache.match(home)) ?? Response.error();
  }
}

async function getAsset(request, url) {
  const cache = await caches.open(CACHE_NAME);
  const full = await cache.match(url.href);
  if (!full) return fetch(request);
  const range = request.headers.get('range');
  if (!range) return full;
  // Local MP3s may be requested with a byte range on iOS and Chromium.
  if (!url.pathname.endsWith('.mp3')) return fetch(request);
  const bytes = await full.arrayBuffer();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return fetch(request);
  const start = match[1] ? Number(match[1]) : Math.max(0, bytes.byteLength - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(bytes.byteLength - 1, Number(match[2])) : bytes.byteLength - 1;
  if (!(start <= end)) return new Response(null, {
    status: 416,
    headers: { 'Content-Range': `bytes */${bytes.byteLength}` },
  });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${bytes.byteLength}`,
      'Content-Type': full.headers.get('content-type') ?? 'audio/mpeg',
    },
  });
}

worker.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || request.headers.has('authorization')) return;
  const url = new URL(request.url);
  if (url.origin !== scope.origin) return;
  if (request.mode === 'navigate') {
    if (url.pathname === scope.pathname || url.pathname === new URL('index.html', scope).pathname) {
      event.respondWith(getHome(request));
    }
    return;
  }
  if (assets.has(url.href)) event.respondWith(getAsset(request, url));
});
