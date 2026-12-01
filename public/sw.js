// Offline-Betrieb: Die Seite startet auch ohne Netz. Programmteile (mit Prüfsumme im Namen) werden einmal
// geladen und behalten, Daten und Bilder beim ersten Ansehen gespeichert. Fremde Dienste werden nie zwischengespeichert.
const SHELL = 'tomei-shell-v1'
const ASSETS = 'tomei-assets-v1'
const MEDIA = 'tomei-media-v1'
const BASE = new URL(self.registration.scope).pathname // z. B. /tomei/
const MAX_MEDIA = 400

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll([BASE, BASE + 'manifest.webmanifest', BASE + 'icons/icon-192.png'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('tomei-') && ![SHELL, ASSETS, MEDIA].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function trim(name, max) {
  const c = await caches.open(name)
  const keys = await c.keys()
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i])
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin || !url.pathname.startsWith(BASE)) return

  // Seiten: zuerst aus dem Netz (immer aktuell), ohne Netz die gespeicherte Startseite (die App findet die Adresse selbst)
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && url.pathname === BASE) caches.open(SHELL).then((c) => c.put(BASE, res.clone()))
          return res
        })
        .catch(() => caches.match(req).then((r) => r || caches.match(BASE))),
    )
    return
  }
  // Programmteile mit Prüfsumme: einmal laden, dann für immer
  if (url.pathname.startsWith(BASE + 'assets/')) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(ASSETS).then((c) => c.put(req, res.clone()))
            return res
          }),
      ),
    )
    return
  }
  // Daten und Bilder: gespeicherte Fassung sofort, im Hintergrund auffrischen
  if (url.pathname.startsWith(BASE + 'data/') || url.pathname.startsWith(BASE + 'images/') || url.pathname.startsWith(BASE + 'icons/')) {
    e.respondWith(
      caches.open(MEDIA).then((c) =>
        c.match(req).then((hit) => {
          const net = fetch(req)
            .then((res) => {
              if (res.ok) c.put(req, res.clone()).then(() => trim(MEDIA, MAX_MEDIA))
              return res
            })
            .catch(() => hit)
          return hit || net
        }),
      ),
    )
  }
})
