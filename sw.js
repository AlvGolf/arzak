/* Arzak · funciona sin conexión: primero la red (cada cambio llega en cuanto hay internet) y, si no hay, lo último
   guardado. La hoja (script.google.com) no se toca: va siempre por la red. */
const CACHE = 'arzak-v27'
const BASICO = ['./', './index.html', './app.css', './app.js', './informe.js', './config.js', './manifest.webmanifest', './iconos/icono-192.png', './iconos/icono-512.png']
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASICO)).catch(() => {}))
  self.skipWaiting()
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', (e) => {
  const r = e.request
  if (r.method !== 'GET') return
  const u = new URL(r.url)
  const propio = u.origin === location.origin
  const letras = /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)
  if (!propio && !letras) return
  if (letras) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)); return res })))
    return
  }
  e.respondWith(
    fetch(r)
      .then((res) => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)) } return res })
      .catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))),
  )
})

// Los avisos al móvil (5 dic): el PC avisa cuando Arzak sube el menú; al tocar el aviso se abre la app.
self.addEventListener('push', (e) => {
  let d = {}
  try { d = e.data ? e.data.json() : {} } catch { d = { cuerpo: e.data ? e.data.text() : '' } }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Arzak', { body: d.cuerpo || 'El menú de la semana está listo.', icon: './iconos/icono-192.png', badge: './iconos/icono-192.png', tag: 'arzak-menu', data: { url: './' } }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ws) => {
    const w = ws.find((c) => new URL(c.url).pathname.startsWith(new URL(self.registration.scope).pathname))
    return w ? w.focus().then((c) => c && c.navigate ? c.navigate(c.url) : c) : self.clients.openWindow('./')
  }))
})
