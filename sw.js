const cacheName="norte-shell-39a7e4221e900987"
const files=["./","./assets/index-BlL7GTtw.js","./assets/index-C823AHeM.css","./assets/inter-latin-wght-normal-B-_oQOMI.woff2","./andes.webp","./icon-180.png","./icon-192.png","./icon-512.png","./metas.svg","./metas.webmanifest"]
const urls = files.map((f) => new URL(f, self.registration.scope).href)
const scopeKey = 'norte-shell-' + encodeURIComponent(self.registration.scope) + '-'
const current = scopeKey + cacheName
// Cache only the interface. User data goes through the opt-in device store.
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(current).then((cache) => cache.addAll(urls)))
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
