const CACHE_NAME = 'cashly-shell-v3'
const CORE_ASSETS = ['/', '/index.html', '/icon.svg', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  // Jangan pernah men-cache sw.js atau manifest agar pembaruan rilis langsung aktif
  if (url.pathname === '/sw.js' || url.pathname === '/manifest.webmanifest') {
    return
  }

  // Navigasi halaman: network-first dengan fallback aman ke index.html / pesan offline
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy))
          }
          return res
        })
        .catch(async () => {
          const cached = await caches.match('/index.html')
          return (
            cached ||
            new Response('Cashly sedang offline. Periksa koneksi internetmu lalu muat ulang.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          )
        })
    )
    return
  }

  // Aset hashed Vite (/assets/*): cache-first karena nama file berubah setiap build
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached
        return fetch(request).then((res) => {
          if (res && res.ok) {
            const copy = res.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return res
        })
      })
    )
    return
  }

  // Aset statis lainnya: network-first dengan fallback cache
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone()
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
        }
        return res
      })
      .catch(async () => {
        const cached = await caches.match(request)
        return cached || new Response('', { status: 504 })
      })
  )
})
