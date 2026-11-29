import type { Scene, Vec3 } from './types'
import { segmentsOf, samplePose } from './timeline'
import { solveSkeleton } from './rig'

/** Полный путь острия и рукояти бойца за один проход сцены (без возврата в начало) */
export interface ScenePaths {
  tip: Vec3[]
  hilt: Vec3[]
  /** Шаг по времени между точками, секунды */
  dt: number
  /** Конец пути: последний кадр и его выдержка */
  end: number
  /** Длина цикла сцены */
  total: number
}

const DT = 0.02
const cache = new WeakMap<Scene, ScenePaths>()

/** Путь считается один раз на сцену — поэтому линия стабильна и не моргает */
export function scenePaths(scene: Scene): ScenePaths {
  const hit = cache.get(scene)
  if (hit) return hit
  const { segs, total } = segmentsOf(scene)
  const last = scene.frames.length - 1
  const lastSeg = segs.find((s) => s.to === last && s.from === Math.max(0, last - 1))
  const end = lastSeg ? lastSeg.start + lastSeg.move + lastSeg.hold : total
  const tip: Vec3[] = []
  const hilt: Vec3[] = []
  for (let t = 0; t <= end + 1e-6; t += DT) {
    const s = samplePose(scene, t)
    const sk = solveSkeleton(s.me, s.meLift)
    tip.push(sk.tip)
    hilt.push(sk.hilt)
  }
  const res = { tip, hilt, dt: DT, end, total }
  cache.set(scene, res)
  return res
}

/** Сколько точек пути уже пройдено в момент time; на возврате к началу — весь путь */
export function pathProgress(p: ScenePaths, time: number): number {
  const t = ((time % p.total) + p.total) % p.total
  if (t >= p.end) return p.tip.length
  return Math.min(p.tip.length, Math.floor(t / p.dt) + 1)
}
