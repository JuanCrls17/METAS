const cacheName="norte-shell-c00c811a13066a4a"
const files=["./","./assets/index-BS9BTuFb.css","./assets/index-Law2M3L4.js","./assets/inter-latin-wght-normal-B-_oQOMI.woff2","./andes.webp","./icon-180.png","./icon-192.png","./icon-512.png","./metas.svg","./metas.webmanifest"]
const urls = files.map((f) => new URL(f, self.registration.scope).href)
const scopeKey = 'norte-shell-' + encodeURIComponent(self.registration.scope) + '-'
const current = scopeKey + cacheName
// Cache only the interface. User data goes through the opt-in device store.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) => cache.addAll(urls))
      .then(() => self.skipWaiting())
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k.startsWith(scopeKey) && k !== current).map((k) => caches.delete(k))
      )
      await self.clients.claim()
    })()
  )
})
self.addEventListener('fetch', (event) => {
  const u = new URL(event.request.url)
  const key = (u.origin + u.pathname).replace(/index\.html$/, '')
  if (event.request.method !== 'GET' || u.origin !== self.location.origin || !urls.includes(key)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(current)
      const cached = await cache.match(key)
      if (key === self.registration.scope) {
        try {
          const controller = new AbortController()
          const timer = setTimeout(() => controller.abort(), 3500)
          const network = await fetch(event.request, { signal: controller.signal }).finally(() =>
            clearTimeout(timer)
          )
          if (network.status < 500) return network
        } catch {}
      }
      return cached || fetch(event.request)
    })()
  )
})

// Lock-screen messages only carry a category. Never display workspace data here.
self.addEventListener('push', (event) => {
  const message = event.data?.text()
  const daily = message === 'daily'
  const test = message === 'test'
  const body = daily
    ? 'Revisa tus metas y organiza tu agenda de hoy.'
    : test
      ? 'Aviso de prueba. Tu dispositivo recibe notificaciones.'
      : 'Tienes un compromiso en tu agenda. Abre METAS para consultarlo.'
  event.waitUntil(
    self.registration.showNotification('METAS', {
      body,
      icon: new URL('icon-192.png', self.registration.scope).href,
      silent: false,
      data: { page: daily ? 'objetivos' : test ? 'resumen' : 'agenda' },
    })
  )
})
self.addEventListener('notificationclick', (event) => {
  const page = event.notification.data?.page
  const hash = ['agenda', 'objetivos', 'resumen'].includes(page) ? page : 'resumen'
  event.notification.close()
  event.waitUntil(
    (async () => {
      const root = self.registration.scope
      const windows = await self.clients.matchAll({ type: 'window' })
      const current = windows.find((client) => client.url.startsWith(root))
      if (current) {
        current.postMessage({ type: 'metas-reminder', page: hash })
        return current.focus()
      }
      return self.clients.openWindow(root + '#' + hash)
    })()
  )
})
