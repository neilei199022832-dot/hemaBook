import { ref } from 'vue'

/** Новая версия уже сохранена: появится при перезагрузке или при переходе на другую страницу (router) */
export const needRefresh = ref(false)
/** Учебник впервые сохранён для работы без сети */
export const offlineReady = ref(false)
/** Браузер готов установить учебник как приложение (Chrome, Edge, Android) */
export const canInstall = ref(false)

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** Как часто открытая страница ищет новую версию */
const CHECK_EVERY = 15 * 60 * 1000
let installEvent: BeforeInstallPromptEvent | null = null

/** Запущено как установленное приложение */
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

/** iPhone и iPad: установка только вручную через «Поделиться» */
export const isIos = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function registerSW() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    installEvent = e as BeforeInstallPromptEvent
    canInstall.value = true
  })
  window.addEventListener('appinstalled', () => {
    installEvent = null
    canInstall.value = false
  })

  // В режиме разработки воркер мешал бы горячей перезагрузке
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  // Воркер включается сам, как только всё скачал. Первая установка — не обновление
  let installed = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (installed) needRefresh.value = true
    else offlineReady.value = true
    installed = true
  })

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      let checked = Date.now()
      const check = () => {
        if (document.visibilityState !== 'visible' || Date.now() - checked < CHECK_EVERY) return
        checked = Date.now()
        reg.update().catch(() => undefined)
      }
      // На телефоне таймеры фоновой вкладки стоят, поэтому проверяем и при возвращении к ней
      document.addEventListener('visibilitychange', check)
      setInterval(check, CHECK_EVERY)
    } catch {
      /* без офлайн-режима учебник всё равно работает */
    }
  })
}

export const applyUpdate = () => window.location.reload()

export async function promptInstall() {
  if (!installEvent) return
  await installEvent.prompt()
  await installEvent.userChoice
  installEvent = null
  canInstall.value = false
}
