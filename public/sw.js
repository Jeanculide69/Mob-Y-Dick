const CACHE_NAME = 'myd-pwa-v1'
const PRECACHE_URLS = ['/manifest.webmanifest', '/icons/icon-192.png', '/logo.png']

const OFFLINE_HTML = `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#0a0a0a" />
  <title>Mob-Y Dick — Hors connexion</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: #0a0a0a;
      color: #f0f0f0;
      font-family: system-ui, -apple-system, sans-serif;
      text-align: center;
    }
    .card {
      max-width: 380px;
      padding: 28px 24px;
      border-radius: 16px;
      background: #141418;
      border: 1px solid rgba(255, 85, 0, 0.35);
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.6);
    }
    h1 {
      margin: 0 0 10px;
      font-size: 1.3rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    p {
      margin: 0 0 20px;
      color: #a8a8b2;
      font-size: 0.92rem;
      line-height: 1.5;
    }
    button {
      padding: 12px 22px;
      border-radius: 8px;
      border: none;
      background: #ff5500;
      color: #fff;
      font-weight: 700;
      font-size: 0.92rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>Mob-Y Dick — Hors connexion</h1>
    <p>Impossible de joindre le serveur pour le moment. Vérifie ton réseau puis réessaie.</p>
    <button type="button" onclick="location.reload()">Réessayer</button>
  </div>
</body>
</html>`

self.addEventListener('install', (event) => {
  event.waitUntil(
    self.caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {}),
  )
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    self.caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('myd-pwa-') && k !== CACHE_NAME)
            .map((k) => self.caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/oracle')) return
  if (request.headers.has('range') || /\.(mp4|webm|mp3|ogg|wav)$/i.test(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok && url.pathname === '/') {
            const copy = res.clone()
            self.caches
              .open(CACHE_NAME)
              .then((cache) => cache.put('/', copy))
              .catch(() => {})
          }
          return res
        })
        .catch(() =>
          self.caches.match('/').then(
            (cached) =>
              cached ||
              new Response(OFFLINE_HTML, {
                status: 503,
                headers: { 'Content-Type': 'text/html; charset=utf-8' },
              }),
          ),
        ),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      self.caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            self.caches
              .open(CACHE_NAME)
              .then((cache) => cache.put(request, copy))
              .catch(() => {})
          }
          return res
        })
      }),
    )
  }
})
