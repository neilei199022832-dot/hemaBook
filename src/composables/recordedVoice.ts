import { partKeys, wholeKey } from '@/data/voicePhrases'

/**
 * Записанные голоса персонажей и тренажёра (как их обновить — README, «Озвучка»).
 * У каждого голоса один mp3 со всеми фразами подряд, а voiceIndex.json хранит, где какая лежит.
 */
type Clip = [start: number, duration: number]
type VoiceIndex = Record<string, { file: string; clips: Record<string, Clip> }>

const RATE = 24000
/** mp3 сдвигает звук примерно на 46 мс; запас попадает в паузу между фразами и не даёт обрезать конец */
const TAIL = 0.06
const loadIndex = () => import('@/data/voiceIndex.json').then((m) => m.default as unknown as VoiceIndex)
const urlOf = (file: string) => `${import.meta.env.BASE_URL}voice/${file}`

const tracks = new Map<string, Promise<Float32Array>>()
function track(who: string, file: string) {
  let t = tracks.get(who)
  if (!t) {
    t = fetch(urlOf(file))
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`voice ${r.status}`))))
      .then((b) => new OfflineAudioContext(1, 1, RATE).decodeAudioData(b))
      .then((b) => b.getChannelData(0))
    tracks.set(who, t)
    // Не загрузилось (нет сети) — в следующий раз попробуем снова
    t.catch(() => tracks.delete(who))
  }
  return t
}

/** 16-битный WAV: элемент audio меняет скорость, не меняя высоту голоса */
function wav(samples: Float32Array) {
  const v = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const str = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
  str(0, 'RIFF')
  v.setUint32(4, 36 + samples.length * 2, true)
  str(8, 'WAVEfmt ')
  v.setUint32(16, 16, true)
  v.setUint16(20, 1, true)
  v.setUint16(22, 1, true)
  v.setUint32(24, RATE, true)
  v.setUint32(28, RATE * 2, true)
  v.setUint16(32, 2, true)
  v.setUint16(34, 16, true)
  str(36, 'data')
  v.setUint32(40, samples.length * 2, true)
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32767, true))
  return URL.createObjectURL(new Blob([v.buffer], { type: 'audio/wav' }))
}

let el: HTMLAudioElement | null = null
let url = ''
/** iOS разрешает звук по таймеру, только если тот же элемент уже звучал по нажатию: проигрываем тишину */
function unlock() {
  if (el) return
  el = new Audio()
  const silence = wav(new Float32Array(240))
  el.src = silence
  el.play().catch(() => {}).finally(() => URL.revokeObjectURL(silence))
}

/** Загружает голос заранее, чтобы первая фраза прозвучала без задержки */
export function preloadVoice(who: string) {
  window.addEventListener('click', unlock, { once: true })
  void loadIndex()
    .then((all) => all[who] && track(who, all[who].file))
    .catch(() => {})
}

/**
 * Произносит фразу записанным голосом. false — такой записи нет или она не загрузилась.
 * isCurrent проверяет, что за время загрузки фразу не сменили.
 */
export async function playRecorded(phrase: string, who: string, rate: number, isCurrent: () => boolean, onEnd: () => void) {
  unlock()
  try {
    const voice = (await loadIndex())[who]
    const whole = voice?.clips[wholeKey(phrase)]
    const clips = whole ? [whole] : partKeys(phrase).map((k) => voice?.clips[k])
    if (!clips.length || clips.some((c) => !c)) return false
    const data = await track(who, voice.file)
    if (!isCurrent() || !el) return true

    const gap = Math.round(RATE * 0.16)
    const parts = clips.map(([s, d]) => data.subarray(Math.round(s * RATE), Math.round((s + d + TAIL) * RATE)))
    const all = new Float32Array(parts.reduce((n, p) => n + p.length + gap, 0))
    let at = 0
    for (const p of parts) {
      all.set(p, at)
      at += p.length + gap
    }
    URL.revokeObjectURL(url)
    url = wav(all)
    el.src = url
    el.defaultPlaybackRate = el.playbackRate = rate
    el.onended = onEnd
    await el.play()
    return true
  } catch {
    // Остановка во время запуска тоже приходит сюда — тогда запасной голос не нужен
    return !isCurrent()
  }
}

export const stopRecorded = () => el?.pause()

/** В фоне сохраняет все голоса для работы без сети и убирает из кэша устаревшие записи */
export function cacheVoices() {
  const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData
  if (saveData || !import.meta.env.PROD) return
  window.setTimeout(async () => {
    // При первом посещении воркер берёт страницу под управление не сразу
    if (!navigator.serviceWorker?.controller) return
    try {
      const files = Object.values(await loadIndex()).map((v) => new URL(urlOf(v.file), location.href).href)
      const cache = await caches.open('hema-lazy')
      for (const req of await cache.keys())
        if (req.url.includes('/voice/') && !files.includes(req.url)) await cache.delete(req)
      for (const f of files) if (!(await cache.match(f))) await cache.add(f)
    } catch {
      /* нет сети или места — голоса загрузятся, когда понадобятся */
    }
  }, 8000)
}
