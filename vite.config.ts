import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto';

/**
 * Zero-dependency build-time PWA plugin (adapted from gnomework-studio/zwergenwald)
 * that generates dist/sw.js with the exact list of emitted Vite assets and a
 * deterministic build hash, working cleanly both at root and under GitHub Pages subpaths (./).
 */
function nibblenestOfflinePwaPlugin(): Plugin {
  return {
    name: 'nibblenest-offline-pwa',
    apply: 'build',
    generateBundle(_options, bundle) {
      const staticAssets = [
        './',
        './index.html',
        './manifest.webmanifest',
        './icons/icon-192.png',
        './icons/icon-512.png',
        './icons/icon-maskable-512.png',
      ];
      const emittedAssets = Object.keys(bundle)
        .filter((name) => name !== 'sw.js')
        .map((name) => `./${name}`);

      const precacheUrls = Array.from(new Set([...staticAssets, ...emittedAssets])).sort();
      const hash = createHash('sha256')
        .update(precacheUrls.join('|'))
        .digest('hex')
        .slice(0, 12);
      const cacheName = `nibblenest-${hash}`;

      const swSource = `/* Auto-generated offline service worker for NibbleNest */
const CACHE_NAME = ${JSON.stringify(cacheName)};
const CACHE_HASH = ${JSON.stringify(hash)};
const APP_ID_MARKER = '<meta name="app-id" content="nibblenest"';
const NAV_REFRESH_TIMEOUT_MS = 3000;
const PRECACHE_PATHS = ${JSON.stringify(precacheUrls, null, 2)};

function toScopedUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

async function fetchAndValidateNav(req) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAV_REFRESH_TIMEOUT_MS);
  try {
    const resp = await fetch(req, { signal: controller.signal, cache: 'no-cache' });
    if (!resp || !resp.ok || resp.redirected) return null;
    const copy = resp.clone();
    const text = await resp.text();
    if (!text.includes(APP_ID_MARKER)) return null;
    const cache = await caches.open(CACHE_NAME);
    await cache.put(toScopedUrl('./index.html'), copy.clone());
    return copy;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_PATHS.map(toScopedUrl)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('nibblenest-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'GET_CACHE_INFO' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ cacheName: CACHE_NAME, cacheHash: CACHE_HASH });
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    const refreshPromise = fetchAndValidateNav(req);
    event.waitUntil(refreshPromise);
    event.respondWith(
      caches
        .match(toScopedUrl('./index.html'))
        .then((cached) => cached || caches.match(toScopedUrl('./')))
        .then((cached) => {
          if (cached) return cached;
          return refreshPromise.then((fresh) => fresh || fetch(req));
        }),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((resp) => {
        if (resp && resp.ok && resp.type === 'basic') {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      });
    }),
  );
});
`;

      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: swSource,
      });
    },
  };
}

import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [nibblenestOfflinePwaPlugin()],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
  },
  server: {
    port: 5173,
    host: true,
  },
});
