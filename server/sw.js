/* Next Period service worker. Built by vite.config.ts (serviceWorker plugin). */
const VERSION = 'np-__VERSION__'
const FONTS = 'np-fonts'
const PRECACHE = __PRECACHE__

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== FONTS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  if (url.origin === self.location.origin) {
    // The Canvas relay is always live; never cache tokens or answers.
    if (url.pathname.startsWith('/api/')) return

    // Pages: try the network first so updates show up, fall back to the saved shell offline.
    if (req.mode === 'navigate') {
      const shell = url.pathname.startsWith('/app') ? '/app/' : '/'
      event.respondWith(
        fetch(req)
          .then((res) => {
            if (res.ok && (url.pathname === '/' || url.pathname === '/app/')) {
              const copy = res.clone()
              caches.open(VERSION).then((c) => c.put(shell, copy))
            }
            return res
          })
          .catch(() => caches.match(shell, { ignoreSearch: true, ignoreVary: true })),
      )
      return
    }

    // Built files have hashed names, so a saved copy is always right.
    event.respondWith(
      caches.match(req, { ignoreVary: true }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(VERSION).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
    return
  }

  // Google Fonts: use the saved copy, refresh it in the background.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS).then((c) =>
        c.match(req, { ignoreVary: true }).then((hit) => {
          const net = fetch(req)
            .then((res) => {
              if (res.ok || res.type === 'opaque') c.put(req, res.clone())
              return res
            })
            .catch(() => hit)
          return hit || net
        }),
      ),
    )
  }
})
