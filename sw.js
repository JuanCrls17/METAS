const cacheName="norte-shell-fa855d8e6fdbd425"
const files=["./","./assets/index-910vLaQW.js","./assets/index-dLrVRVOa.css","./assets/inter-latin-wght-normal-B-_oQOMI.woff2","./andes.webp","./icon-180.png","./icon-192.png","./icon-512.png","./metas.svg","./metas.webmanifest"]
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
const messages = {
  daily: ['Revisa tus metas y organiza tu agenda de hoy.', 'objetivos'],
  test: ['Aviso de prueba. Tu dispositivo recibe notificaciones.', 'resumen'],
  agenda: ['Tienes un compromiso en tu agenda. Abre METAS para consultarlo.', 'agenda'],
}
const dateKinds = [
  ['milestone', 'hito', 'hitos'],
  ['work', 'trabajo', 'trabajos'],
  ['goal', 'meta', 'metas'],
  ['control', 'control', 'controles'],
]
// El texto se arma aquí con cantidades. Cualquier otro contenido recibido se ignora.
function datesText(days) {
  return [
    ['0', 'Hoy'],
    ['1', 'Mañana'],
    ['3', 'En 3 días'],
    ['7', 'En 7 días'],
  ]
    .map(([day, label]) => {
      const parts = dateKinds
        .map(([kind, one, many]) => [Number(days?.[day]?.[kind]), one, many])
        .filter(([n]) => Number.isInteger(n) && n > 0)
        .map(([n, one, many]) => n + ' ' + (n === 1 ? one : many))
      const last = parts.pop()
      return last && label + ': ' + (parts.length ? parts.join(', ') + ' y ' : '') + last + '.'
    })
    .filter(Boolean)
    .join(' ')
}
function readMessage(text) {
  if (Object.hasOwn(messages, text)) return messages[text]
  try {
    const { kind, days } = JSON.parse(text)
    const summary = kind === 'dates' && datesText(days)
    if (summary) return ['Fechas clave. ' + summary, 'fechas']
  } catch {}
  return messages.agenda
}
self.addEventListener('push', (event) => {
  const [body, page] = readMessage(event.data?.text())
  event.waitUntil(
    self.registration.showNotification('METAS', {
      body,
      icon: new URL('icon-192.png', self.registration.scope).href,
      silent: false,
      data: { page },
    })
  )
})
self.addEventListener('notificationclick', (event) => {
  const page = event.notification.data?.page
  const hash = ['agenda', 'fechas', 'objetivos', 'resumen'].includes(page) ? page : 'resumen'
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
