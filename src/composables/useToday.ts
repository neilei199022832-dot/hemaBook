import { readonly, ref } from 'vue'
import { todayKey } from '@/lesson/daily'

/**
 * «Сегодня» по часовому поясу устройства пользователя (YYYY-MM-DD), реактивно.
 * Меняется ровно в местную полночь, даже если вкладка или установленное приложение не закрывались.
 * Телефон и браузер усыпляют таймеры фоновых вкладок, поэтому день перепроверяется ещё и при возвращении
 * на страницу и раз в минуту.
 */
const today = ref(todayKey())
let started = false

function check() {
  const k = todayKey()
  if (k !== today.value) today.value = k
}

function scheduleMidnight() {
  const now = new Date()
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1)
  setTimeout(() => {
    check()
    scheduleMidnight()
  }, next.getTime() - now.getTime())
}

function start() {
  if (started || typeof window === 'undefined') return
  started = true
  scheduleMidnight()
  setInterval(check, 60_000)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check())
  window.addEventListener('focus', check)
  window.addEventListener('pageshow', check)
}

export function useToday() {
  start()
  return readonly(today)
}

/** Дата из ключа YYYY-MM-DD как местная полночь (а не полночь по UTC, как у Date.parse) */
export function dateOfKey(key: string) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Часовой пояс устройства для подписи: «Europe/Moscow, UTC+3» */
export function timeZoneLabel() {
  const off = -new Date().getTimezoneOffset()
  const h = Math.trunc(Math.abs(off) / 60)
  const mm = Math.abs(off) % 60
  const utc = `UTC${off < 0 ? '−' : '+'}${h}${mm ? ':' + String(mm).padStart(2, '0') : ''}`
  let zone = ''
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? ''
  } catch {
    /* нет Intl */
  }
  return zone ? `${zone}, ${utc}` : utc
}
