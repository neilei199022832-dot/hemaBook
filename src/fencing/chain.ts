import type { Scene } from './types'
import { segmentsOf } from './timeline'

/** Звенья кинетической цепи: сила идёт от земли к клинку */
export type ChainPart = 'legs' | 'pelvis' | 'torso' | 'arms'
export const CHAIN_PARTS: ChainPart[] = ['legs', 'pelvis', 'torso', 'arms']
export const CHAIN_LABEL: Record<ChainPart, string> = {
  legs: 'Ноги',
  pelvis: 'Таз',
  torso: 'Корпус',
  arms: 'Руки и клинок'
}

/** Яркость подсветки каждого звена, 0…1 */
export type ChainState = Record<ChainPart, number>

/** Центры волны по ходу движения (доля перехода): ноги начинают раньше, руки — последними */
const CENTER: Record<ChainPart, number> = { legs: 0.05, pelvis: 0.3, torso: 0.55, arms: 0.82 }
const WIDTH = 0.38

/**
 * Состояние подсветки цепи в момент time.
 * «Силовые» переходы — те, что приходят в кадр с попаданием бойца;
 * если попаданий нет, — переход в последний кадр.
 */
export function chainAt(scene: Scene, time: number): ChainState | null {
  const { segs, total } = segmentsOf(scene)
  const f = scene.frames
  const t = ((time % total) + total) % total
  const isHit = (i: number) => f[i].hit === 'me' || f[i].hit === 'both'
  let power = segs.filter((s) => s.to > 0 && s.to === s.from + 1 && isHit(s.to))
  if (!power.length) power = segs.filter((s) => s.to === f.length - 1 && s.from === f.length - 2)

  let best: ChainState | null = null
  for (const s of power) {
    // Волна начинается чуть раньше самого движения и гаснет в выдержке
    const u = (t - s.start) / Math.max(s.move, 0.15)
    if (u < -0.35 || u > 1.6) continue
    const st = {} as ChainState
    for (const p of Object.keys(CENTER) as ChainPart[]) {
      const d = Math.abs(u - CENTER[p])
      let v = Math.max(0, 1 - d / WIDTH)
      // Руки держат свет до конца удара
      if (p === 'arms' && u > CENTER.arms) v = Math.max(0, 1 - (u - CENTER.arms) / 0.7)
      st[p] = v
    }
    if (!best || st.arms + st.legs > best.arms + best.legs) best = st
  }
  return best
}
