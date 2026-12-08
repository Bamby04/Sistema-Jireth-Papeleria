// Service worker de Jireht: permite abrir la app aunque falle el internet
const CACHE = 'jireht-v2'

// Archivos que se guardan apenas se instala la app
const PRECACHE = [
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/icon-192.png',
  '/icon-512.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)))
  self.skipWaiting()
})

// Borra cachés de versiones anteriores
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((claves) =>
      Promise.all(claves.filter((clave) => clave !== CACHE).map((clave) => caches.delete(clave))),
    ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Solo GET del mismo sitio. La API y Supabase siempre van a la red (datos frescos)
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return
  }

  // Páginas: primero la red; sin internet, la última copia guardada
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((respuesta) => {
          // Solo guarda páginas normales, nunca redirecciones (como /admin → /login)
          if (respuesta.ok && respuesta.type === 'basic') {
            const copia = respuesta.clone()
          
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put('/index.html', copia)))
          }
          return respuesta
        })
        .catch(() => caches.match('/index.html')),
    )
    return
  }

  // Archivos estáticos (JS, CSS, íconos): primero el caché, si no está se descarga y se guarda
  event.respondWith(
    caches.match(request).then(
      (guardado) =>
        guardado ||
        fetch(request).then((respuesta) => {
          if (respuesta.ok) {
            const copia = respuesta.clone()
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copia)))
          }
          return respuesta
        }),
    ),
  )
})