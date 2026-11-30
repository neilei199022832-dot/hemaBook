import { ref } from 'vue'

/** Есть новая версия учебника, она ждёт подтверждения */
export const needRefresh = ref(false)
/** Учебник впервые сохранён для работы без сети */
export const offlineReady = ref(false)
/** Браузер готов установить учебник как приложение (Chrome, Edge, Android) */
export const canInstall = ref(false)

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let waiting: ServiceWorker | null = null
let installEvent: BeforeInstallPromptEvent | null = null
let updating = false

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

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Перезагрузка только по кнопке «Обновить», а не при первой установке
    if (updating) window.location.reload()
  })

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      const onWaiting = (w: ServiceWorker) => {
        waiting = w
        needRefresh.value = true
      }
      if (reg.waiting && navigator.serviceWorker.controller) onWaiting(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const w = reg.installing
        w?.addEventListener('statechange', () => {
          if (w.state !== 'installed') return
          if (navigator.serviceWorker.controller) onWaiting(w)
          else offlineReady.value = true
        })
      })
      // Открытое надолго приложение раз в час проверяет обновления
      setInterval(() => void reg.update().catch(() => undefined), 60 * 60 * 1000)
    } catch {
      /* без офлайн-режима учебник всё равно работает */
    }
  })
}

export function applyUpdate() {
  if (!waiting) return window.location.reload()
  updating = true
  waiting.postMessage('skip-waiting')
}

export async function promptInstall() {
  if (!installEvent) return
  await installEvent.prompt()
  await installEvent.userChoice
  installEvent = null
  canInstall.value = false
}
