/**
 * ============================================================================
 *  OUR TOOLS — Service Worker
 *  Strategi:
 *   · Shell aplikasi (HTML/CSS/JS/aset) → cache-first, diperbarui di latar
 *   · config.js                        → SELALU jaringan (jangan di-cache!)
 *   · CDN (html5-qrcode, JsBarcode, font) → cache-first
 *   · API Apps Script (POST)             → selalu jaringan, tidak di-cache
 *
 *  PENTING: js/config.js sengaja TIDAK dimasukkan ke SHELL_FILES.
 *  File itu berisi API_URL yang diubah saat deploy. Kalau di-cache,
 *  browser akan terus memakai versi lama dan aplikasi melaporkan
 *  "Backend belum tersambung" walau file di server sudah benar.
 * ============================================================================
 */

var VERSION = 'ourtools-v1.1.0';
var SHELL_CACHE = VERSION + '-shell';
var CDN_CACHE = VERSION + '-cdn';

var SHELL_FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/loader.js',
  './js/api.js',
  './js/ui.js',
  './js/scanner.js',
  './js/barcode.js',
  './js/app.js',
  './js/views/login.js',
  './js/views/manage.js',
  './js/views/borrow.js',
  './js/views/return.js',
  './js/views/labels.js',
  './js/views/karyawan.js',
  './js/views/settings.js',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

/* File konfigurasi yang harus SELALU diambil dari jaringan. */
var NO_CACHE = [
  'js/config.js'
];

var CDN_HOSTS = [
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

/* ---------- install ---------- */
self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(function (cache) {
        /* addAll gagal total bila satu file 404 — tambahkan satu per satu */
        return Promise.all(SHELL_FILES.map(function (url) {
          return cache.add(new Request(url, { cache: 'reload' })).catch(function () { return null; });
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

/* ---------- activate ---------- */
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key !== SHELL_CACHE && key !== CDN_CACHE) return caches.delete(key);
          return null;
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* ---------- fetch ---------- */
self.addEventListener('fetch', function (event) {
  var req = event.request;

  /* hanya GET yang ditangani; POST ke API selalu langsung ke jaringan */
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* API Apps Script & Google — jangan pernah di-cache */
  if (url.hostname.indexOf('script.google') >= 0 ||
      url.hostname.indexOf('googleusercontent') >= 0 ||
      url.hostname.indexOf('googleapis.com') === 0 && url.pathname.indexOf('/macros/') >= 0) {
    return;
  }

  /* CDN: cache-first */
  if (CDN_HOSTS.indexOf(url.hostname) >= 0) {
    event.respondWith(
      caches.open(CDN_CACHE).then(function (cache) {
        return cache.match(req).then(function (hit) {
          if (hit) return hit;
          return fetch(req).then(function (res) {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(req, res.clone()).catch(function () {});
            }
            return res;
          }).catch(function () {
            return hit || Response.error();
          });
        });
      })
    );
    return;
  }

  /* config.js: SELALU ambil dari jaringan, jangan pernah disajikan dari cache.
     File ini berisi API_URL yang bisa berubah; kalau di-cache, aplikasi
     akan terus melaporkan "Backend belum tersambung". */
  if (NO_CACHE.some(function (f) { return url.pathname.indexOf(f) >= 0; })) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(function () {
        return new Response('window.APP_CONFIG = { API_URL: "" };',
          { headers: { 'Content-Type': 'application/javascript' } });
      })
    );
    return;
  }

  /* Navigasi halaman: network-first agar update cepat, fallback ke cache */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(function (res) {
          var copy = res.clone();
          caches.open(SHELL_CACHE).then(function (c) { c.put('./index.html', copy).catch(function () {}); });
          return res;
        })
        .catch(function () {
          return caches.match('./index.html').then(function (hit) {
            return hit || caches.match('./') || Response.error();
          });
        })
    );
    return;
  }

  /* Aset lokal: cache-first + revalidate di latar */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(function (hit) {
        var jaringan = fetch(req).then(function (res) {
          if (res && res.ok) {
            caches.open(SHELL_CACHE).then(function (c) { c.put(req, res.clone()).catch(function () {}); });
          }
          return res;
        }).catch(function () { return hit || Response.error(); });

        return hit || jaringan;
      })
    );
  }
});

/* ---------- pesan dari halaman ---------- */
self.addEventListener('message', function (event) {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data.type === 'CLEAR_CACHE') {
    caches.keys().then(function (keys) {
      keys.forEach(function (k) { caches.delete(k); });
    });
  }
});
