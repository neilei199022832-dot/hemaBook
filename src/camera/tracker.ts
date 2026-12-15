import type { PoseFrame } from './analyze'
import type { Blade } from './blade'
import type { StrikeKind } from './classify'
import { findMoves, handSample, smoothSamples, type HandSample } from './motion'
import { readStance, readStrike, type GuardRead, type Strike } from './recognize'

/** Сколько секунд помним */
const MEMORY = 2.5
/** Движение разбираем, когда кисти простояли столько после него */
const SETTLE = 0.22
/** …и не позже этого: старое движение уже ни к чему */
const STALE = 0.8
/** После удара кисти возвращаются в стойку — это похоже на укол или удар снизу, но им не является */
const RETURN = 1.5

export interface TimedStrike extends Strike {
  /** Начало и конец движения, секунды */
  start: number
  end: number
}

/** Следит за руками кадр за кадром: в какой они стойке и какие удары только что закончились */
export class MoveTracker {
  private raw: HandSample[] = []
  private judged = 0
  private lastStrike = -Infinity
  /** Стойка сейчас; null — руки движутся */
  stance: GuardRead | null = null

  reset() {
    this.raw = []
    this.judged = 0
    this.lastStrike = -Infinity
    this.stance = null
  }

  /** Забыть всё, что было до этого момента: новое упражнение не должно засчитать старый удар */
  skip() {
    this.judged = this.raw[this.raw.length - 1]?.t ?? 0
    this.lastStrike = -Infinity
  }

  /** Новый кадр. Возвращает удары, которые закончились к этому моменту */
  push(frame: PoseFrame, blade: Blade | null): TimedStrike[] {
    const s = handSample(frame, blade)
    const prev = this.raw[this.raw.length - 1]
    // Человек пропадал из кадра — прошлое уже ни о чём не говорит
    if (s && prev && s.t - prev.t > 0.5) this.reset()
    if (s) this.raw.push(s)
    while (this.raw.length && frame.t - this.raw[0].t > MEMORY) this.raw.shift()
    const xs = smoothSamples(this.raw)
    this.stance = readStance(xs)
    const now = xs[xs.length - 1]?.t ?? 0
    const found: TimedStrike[] = []
    for (const m of findMoves(xs)) {
      const [from, to] = [xs[m.from].t, xs[m.to].t]
      if (from < this.judged - 0.12 || to <= this.judged || now - to < SETTLE || now - to > STALE)
        continue
      const strike = readStrike(m)
      if (!strike) continue
      const back = from - this.lastStrike < RETURN
      const fits = back
        ? strike.fits.filter((k): k is StrikeKind => k === 'above' || k === 'zwerch')
        : strike.fits
      if (!fits.length) continue
      this.judged = to
      this.lastStrike = to
      found.push({
        ...strike,
        fits,
        kind: fits.includes(strike.kind) ? strike.kind : fits[0],
        start: from,
        end: to
      })
    }
    return found
  }
}
