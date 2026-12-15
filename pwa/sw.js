/* eslint-env serviceworker */
/*
 * Сервис-воркер учебника: сохраняет все файлы сборки при первом открытии,
 * после этого учебник работает без интернета. Список файлов и версию
 * подставляет плагин offlineSw() из vite.config.ts.
 */
const VERSION = '__VERSION__'
const PRECACHE = self.__PRECACHE__
const CACHE = `hema-${VERSION}`
/** Модель и библиотека камеры: тяжёлые и редко меняются — живут в своём кэше между версиями */
const LAZY_CACHE = 'hema-lazy'
/** Шрифты книжного оформления: сохраняются, когда страница впервые загрузит их под управлением воркера */
const isFont = (url) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
const isLazy = (url) => isFont(url) || /\/(models|mediapipe)\//.test(url.pathname)
const scoped = (path) => new URL(path, self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((p) => new Request(scoped(p), { cache: 'reload' }))))
  )
})

// Новая версия ждёт, пока пользователь не нажмёт «Обновить»
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('hema-') && key !== CACHE && key !== LAZY_CACHE) await caches.delete(key)
      }
      await self.clients.claim()
    })()
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin && !isFont(url)) return

  // Любой адрес учебника открывает index.html — маршрут разберёт vue-router
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match(scoped('./index.html')).then((cached) => cached || fetch(req))
    )
    return
  }

  // Файлы сборки неизменны (в имени хеш): сначала кэш, потом сеть с сохранением
  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(isLazy(url) ? LAZY_CACHE : CACHE).then((cache) => cache.put(req, copy))
          }
          return res
        })
    )
  )
})
