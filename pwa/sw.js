/* eslint-env serviceworker */
/*
 * Сервис-воркер учебника: сохраняет все файлы сборки при первом открытии,
 * после этого учебник работает без интернета. Список файлов и версию
 * подставляет плагин offlineSw() из vite.config.ts.
 */
const VERSION = '__VERSION__'
const PRECACHE = self.__PRECACHE__
const CACHE = `hema-${VERSION}`
/** Камера, голоса и гравюры: тяжёлые и редко меняются — живут в своём кэше между версиями */
const LAZY_CACHE = 'hema-lazy'
/** Шрифты книжного оформления: сохраняются, когда страница впервые загрузит их под управлением воркера */
const isFont = (url) => url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
const isLazy = (url) => isFont(url) || /\/(models|mediapipe|voice|plates)\//.test(url.pathname)

/** Кладёт файл в кэш. У тяжёлых файлов удаляет прежние версии того же пути (?v=…) */
const store = async (req, res, url) => {
  const lazy = isLazy(url)
  const cache = await caches.open(lazy ? LAZY_CACHE : CACHE)
  await cache.put(req, res)
  if (!lazy || isFont(url)) return
  for (const old of await cache.keys()) {
    const u = new URL(old.url)
    if (u.origin === url.origin && u.pathname === url.pathname && u.search !== url.search) await cache.delete(old)
  }
}
/** Сначала кэш своей версии: в прошлой лежит файл с тем же адресом, но старый */
const cached = async (req) => (await (await caches.open(CACHE)).match(req)) ?? caches.match(req)
const scoped = (path) => new URL(path, self.registration.scope).href

/**
 * Один файл в кэш новой версии. Файлы из assets/ с хешем в имени берём из прежнего кэша, если они не изменились,
 * остальные качаем с повторами: один обрыв связи не должен оставлять приложение на старой версии.
 * Прерванная установка продолжается с того же места: то, что уже лежит в кэше этой версии, не качаем снова.
 */
const precache = async (cache, path) => {
  const url = scoped(path)
  const hashed = path.startsWith('./assets/')
  // Без страницы и кода приложение не откроется; иконка или портрет догрузятся при показе
  const required = hashed || path === './' || path === './index.html'
  if (await cache.match(url)) return
  const kept = hashed && (await caches.match(url))
  if (kept) return cache.put(url, kept)
  for (let attempt = 1; ; attempt++) {
    try {
      // Версия в адресе — чтобы CDN не отдал прежний index.html сразу после публикации
      const res = await fetch(new Request(hashed ? url : `${url}?v=${VERSION}`, { cache: 'reload' }))
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      return await cache.put(url, res)
    } catch (e) {
      if (attempt === 4) {
        if (required) throw e
        return
      }
      await new Promise((r) => setTimeout(r, attempt * 1500))
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE)
      const queue = [...PRECACHE]
      const worker = async () => {
        for (let p = queue.shift(); p; p = queue.shift()) await precache(cache, p)
      }
      await Promise.all(Array.from({ length: 6 }, worker))
      // Не ждём, пока закроют все вкладки: на телефоне они живут неделями, и обычная перезагрузка
      // показывала бы старую версию. Открытые страницы доработают на своём кэше (см. activate)
      await self.skipWaiting()
    })()
  )
})

// Страницы, открытые до этой схемы, по кнопке «Обновить» просят воркер включиться и ждут его смены.
// Он уже включён, поэтому перезагружаем такую страницу сами
self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') event.waitUntil(event.source.navigate(event.source.url))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Прошлую версию оставляем до следующего обновления: открытым страницам ещё нужны её файлы
      const old = (await caches.keys()).filter((k) => k.startsWith('hema-') && k !== CACHE && k !== LAZY_CACHE)
      for (const key of old.slice(0, -1)) await caches.delete(key)
      // Модели рыцаря, сохранённые до того, как в адресе появилась версия
      const lazy = await caches.open(LAZY_CACHE)
      for (const req of await lazy.keys()) {
        if (/\/models\/knight\/[^?]+$/.test(req.url)) await lazy.delete(req)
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
      cached(scoped('./index.html')).then((hit) => hit || fetch(req))
    )
    return
  }

  // Файлы сборки неизменны (в имени хеш или ?v= с версией): сначала кэш, потом сеть с сохранением
  event.respondWith(
    cached(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) event.waitUntil(store(req, res.clone(), url))
          return res
        })
    )
  )
})
