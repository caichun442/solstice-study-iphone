/* Focus — Lightweight Offline Service Worker */
const CACHE_NAME = 'focus-study-v10';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './manifest-dial.json',
  './manifest-hourglass.json',
  './icons/icon.svg',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-dial-180.png',
  './icons/icon-dial-192.png',
  './icons/icon-dial-512.png',
  './icons/icon-hourglass-180.png',
  './icons/icon-hourglass-192.png',
  './icons/icon-hourglass-512.png',
  './css/tokens.css',
  './css/textures.css',
  './css/layout.css',
  './css/components.css',
  './js/storage.js',
  './js/i18n.js',
  './js/theme-engine.js',
  './js/world/particles.js',
  './js/world/scenes.js',
  './js/world/world-engine.js',
  './js/audio/synth-engine.js',
  './js/audio/music-player.js',
  './js/timer.js',
  './js/achievements.js',
  './js/dictionary.js',
  './js/ai-chat.js',
  './js/workspace.js',
  './js/pet.js',
  './js/settings.js',
  './js/app.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        APP_SHELL.map(function (url) {
          return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first so updates show immediately, falling back to cache offline
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.status === 200) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
