import { useStorage } from '@vueuse/core'

/**
 * Отклик интерфейса: вибрация на телефоне и звуки (лязг стали, шелест страницы, верно / неверно).
 * Звуки синтезируются Web Audio — без файлов, работают и без сети. По умолчанию звуки выключены,
 * вибрация включена (её нет на компьютерах и в iOS — там вызов просто ничего не делает).
 */
export type FeedbackKind = 'right' | 'wrong' | 'command' | 'page' | 'stamp' | 'tap'

export const soundOn = useStorage<boolean>('feedback-sound', false)
export const vibrationOn = useStorage<boolean>('feedback-vibration', true)

export const canVibrate = typeof navigator !== 'undefined' && 'vibrate' in navigator

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

const PATTERN: Record<FeedbackKind, number | number[]> = {
  right: 18,
  wrong: [40, 50, 40],
  command: 70,
  page: 0,
  stamp: [12, 30, 25],
  tap: 6
}

let ctx: AudioContext | null = null
function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Короткий отрезок белого шума */
function noise(a: AudioContext, seconds: number) {
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * seconds), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = a.createBufferSource()
  src.buffer = buf
  return src
}

function envelope(a: AudioContext, peak: number, attack: number, decay: number, at = a.currentTime) {
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(peak, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
  g.connect(a.destination)
  return g
}

/** Лязг клинков: негармоничные обертоны металла и щелчок удара */
function clang(a: AudioContext, volume = 0.18) {
  const t = a.currentTime
  for (const [f, v, d] of [
    [1180, 1, 0.9],
    [2730, 0.6, 0.6],
    [4110, 0.45, 0.45],
    [5960, 0.3, 0.3]
  ]) {
    const o = a.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(f * (0.98 + Math.random() * 0.04), t)
    o.connect(envelope(a, volume * v, 0.003, d))
    o.start(t)
    o.stop(t + d + 0.05)
  }
  const n = noise(a, 0.05)
  const hp = a.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 2500
  n.connect(hp).connect(envelope(a, volume * 0.8, 0.001, 0.04))
  n.start(t)
}

/** Шелест страницы: шум, фильтр которого проезжает сверху вниз */
function pageFlip(a: AudioContext) {
  const t = a.currentTime
  const n = noise(a, 0.28)
  const bp = a.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 0.9
  bp.frequency.setValueAtTime(3800, t)
  bp.frequency.exponentialRampToValueAtTime(900, t + 0.25)
  n.connect(bp).connect(envelope(a, 0.09, 0.04, 0.22))
  n.start(t)
}

function tone(a: AudioContext, freq: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  const o = a.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(freq, at)
  o.connect(envelope(a, vol, 0.01, dur, at))
  o.start(at)
  o.stop(at + dur + 0.05)
}

function play(kind: FeedbackKind) {
  const a = audio()
  if (!a) return
  const t = a.currentTime
  if (kind === 'command') return clang(a)
  if (kind === 'page') return pageFlip(a)
  if (kind === 'stamp') {
    // Печать: глухой удар и короткий звон
    const n = noise(a, 0.12)
    const lp = a.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 400
    n.connect(lp).connect(envelope(a, 0.35, 0.002, 0.1))
    n.start(t)
    return clang(a, 0.07)
  }
  if (kind === 'right') {
    tone(a, 784, t, 0.25, 0.12)
    tone(a, 1175, t + 0.08, 0.35, 0.1)
    return
  }
  if (kind === 'wrong') {
    tone(a, 196, t, 0.25, 0.16, 'triangle')
    tone(a, 147, t + 0.09, 0.3, 0.14, 'triangle')
  }
}

/** Отклик на событие: вибрация и/или звук — по настройкам ученика. sound: false — только вибрация */
export function feedback(kind: FeedbackKind, opts: { sound?: boolean } = {}) {
  if (vibrationOn.value && canVibrate && !reduced() && PATTERN[kind]) {
    try {
      navigator.vibrate(PATTERN[kind])
    } catch {
      /* вибрация запрещена браузером */
    }
  }
  if (soundOn.value && opts.sound !== false && kind !== 'tap') {
    try {
      play(kind)
    } catch {
      /* звук недоступен */
    }
  }
}
