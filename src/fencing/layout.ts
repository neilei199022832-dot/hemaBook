import type { Frame, Pose, Scene, Vec2, Vec3 } from './types'
import { add, len, mul, sub } from './math'
import { contactShift } from './contact'
import { extendArms, pullBack } from './reach'
import { solveSkeleton } from './rig'

/**
 * Расстановка шагов. В описаниях сцен стойка задаётся целиком вокруг центра (poses.ts), поэтому при
 * смене ног обе стопы меняются местами. Здесь бойцы сдвигаются вперёд или назад так, чтобы опорная
 * стопа оставалась на земле, а шагала другая. Взаимное положение бойцов в кадрах, где они
 * касаются друг друга, сохраняется; начальная дистанция при этом растёт на длину шагов.
 */

export const DEFAULT_DISTANCE = 2.2
/** Насколько может вырасти начальная дистанция, метры */
const MAX_EXTRA = 1.1
/** Стопа, которой до прежнего места меньше, остаётся стоять, метры */
const SNAP = 0.08

type Side = 'me' | 'opp'
const SIDES: Side[] = ['me', 'opp']

const leftFront = (p: Pose) => p.lf[0] >= p.rf[0]
const swaps = (a: Pose, b: Pose) => leftFront(a) !== leftFront(b)
/** Та же поза на d метров ближе к противнику (или дальше от него) */
export const moveX = (p: Pose, d: number): Pose => ({
  ...p,
  pelvis: [p.pelvis[0] + d, p.pelvis[1], p.pelvis[2]],
  hilt: [p.hilt[0] + d, p.hilt[1], p.hilt[2]],
  lf: [p.lf[0] + d, p.lf[1]],
  rf: [p.rf[0] + d, p.rf[1]]
})

/** Бойцы взаимодействуют: попадание, связка, клинок у тела или близкая дистанция */
function touching(f: Frame, me: Pose, opp: Pose, distance: number) {
  if (f.hit || f.bind) return true
  if (distance - me.pelvis[0] - opp.pelvis[0] < 1.35) return true
  const world = (p: Vec3): Vec3 => [distance - p[0], p[1], -p[2]]
  const a = solveSkeleton(me)
  const b = solveSkeleton(opp)
  const blade = (from: Vec3, to: Vec3) => [0.2, 0.4, 0.6, 0.8, 1].map((k) => add(from, mul(sub(to, from), k)))
  const mine = blade(a.hilt, a.tip)
  const his = blade(world(b.hilt), world(b.tip))
  const near = (p: Vec3, list: Vec3[], r: number) => list.some((q) => len(sub(p, q)) < r)
  return (
    mine.some((p) => near(p, his, 0.2) || near(p, [world(b.head), world(b.chest), world(b.handR)], 0.25)) ||
    his.some((p) => near(p, [a.head, a.chest, a.handR], 0.25))
  )
}

/** Взвешенный метод наименьших квадратов: нормальные уравнения и исключение Гаусса */
class LeastSquares {
  private readonly m: number[][]
  constructor(private readonly n: number) {
    this.m = Array.from({ length: n }, () => new Array<number>(n + 1).fill(0))
  }
  /** Σ kᵢ·xᵢ = rhs с весом w; индекс −1 — известный ноль */
  row(terms: [number, number][], rhs: number, w: number) {
    const t = terms.filter(([i]) => i >= 0)
    for (const [i, a] of t) {
      for (const [j, b] of t) this.m[i][j] += w * a * b
      this.m[i][this.n] += w * a * rhs
    }
  }
  solve(): number[] {
    const { n } = this
    const m = this.m.map((r) => [...r])
    for (let c = 0; c < n; c++) {
      let p = c
      for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r
      ;[m[c], m[p]] = [m[p], m[c]]
      if (Math.abs(m[c][c]) < 1e-12) continue
      for (let r = 0; r < n; r++) {
        if (r === c) continue
        const k = m[r][c] / m[c][c]
        if (k) for (let j = c; j <= n; j++) m[r][j] -= k * m[c][j]
      }
    }
    return m.map((r, i) => (Math.abs(r[i]) < 1e-12 ? 0 : r[n] / r[i]))
  }
}

/** Сдвиги бойцов по кадрам и прибавка к дистанции */
function solveOffsets(raw: Frame[], frames: Frame[], distance: number) {
  const n = frames.length
  const E = 2 * (n - 1)
  const idx = (side: Side, i: number) => (i === 0 ? -1 : (side === 'me' ? 0 : n - 1) + i - 1)
  const contact = frames.map((f) => touching(f, f.me, f.opp!, distance))
  const build = (extra?: number) => {
    const ls = new LeastSquares(E + 1)
    if (extra === undefined) ls.row([[E, 1]], 0, 0.001)
    else ls.row([[E, 1]], extra, 1e6)
    for (let i = 0; i < n; i++) {
      // Взаимное положение: сдвиги навстречу друг другу равны прибавке к дистанции
      if (contact[i] || i > 0) ls.row([[idx('me', i), 1], [idx('opp', i), 1], [E, -1]], 0, contact[i] ? 1e4 : 0.02)
      if (i === 0) continue
      for (const side of SIDES) {
        const [a, b] = [frames[i - 1][side]!, frames[i][side]!]
        const [a0, b0] = [raw[i - 1][side]!, raw[i][side]!]
        const planned = b0.pelvis[0] - a0.pelvis[0]
        let move = planned - (b.pelvis[0] - a.pelvis[0])
        if (swaps(a, b)) {
          // Шаг вперёд — на месте передняя стопа, шаг назад — задняя
          const left = leftFront(a) === planned >= -0.05
          move = left ? a.lf[0] - b.lf[0] : a.rf[0] - b.rf[0]
        }
        const still = JSON.stringify(a0) === JSON.stringify(b0)
        ls.row([[idx(side, i), 1], [idx(side, i - 1), -1]], move, still ? 3 : 1)
        ls.row([[idx(side, i), 1]], 0, 0.001)
      }
    }
    return ls.solve()
  }
  let x = build()
  if (x[E] < 0 || x[E] > MAX_EXTRA) x = build(Math.min(MAX_EXTRA, Math.max(0, x[E])))
  const at = (side: Side, i: number) => (i === 0 ? 0 : x[idx(side, i)])
  return { at, extra: x[E] }
}

/** Опорная стопа не скользит: малые сдвиги убираются */
function plantFeet(poses: Pose[]): Pose[] {
  const out: Pose[] = [poses[0]]
  const keep = (was: Vec2, now: Vec2): Vec2 => (Math.hypot(was[0] - now[0], was[1] - now[1]) < SNAP ? was : now)
  for (let i = 1; i < poses.length; i++) {
    const prev = out[i - 1]
    out.push({ ...poses[i], lf: keep(prev.lf, poses[i].lf), rf: keep(prev.rf, poses[i].rf) })
  }
  return out
}

/** …а затем бьющий подходит или отступает ровно настолько, чтобы клинок коснулся цели (см. contact.ts) */
function approach(f: Frame, distance: number): Frame {
  if (!f.opp) return f
  const zone = f.zone ?? 'head'
  const mine = f.hit === 'opp' ? null : contactShift(f.me, f.opp, distance, zone)
  const his = f.hit === 'me' ? null : contactShift(f.opp, f.me, distance, zone)
  // Обоюдное попадание: сближаются, пока не достанут оба
  if (mine !== null) return { ...f, me: moveX(f.me, Math.max(mine, his ?? mine)) }
  return { ...f, opp: moveX(f.opp, his!) }
}

function build(scene: Scene): Scene {
  const raw = scene.frames
  const distance = scene.distance ?? DEFAULT_DISTANCE
  // Удары доводятся на вытянутых руках: корпус отходит назад относительно меча (см. reach.ts)…
  let frames: Frame[] = raw.map((f) => {
    if (!f.hit || f.noReach) return f
    const me = f.hit === 'opp' ? f.me : extendArms(f.me)
    const opp = f.opp && f.hit !== 'me' ? extendArms(f.opp) : f.opp
    return approach({ ...f, me, opp, reach: f.me.pelvis[0] - me.pelvis[0] }, distance)
  })
  const paired = raw.length > 1 && raw.every((f) => f.opp)
  if (!paired || scene.seamless || scene.fixed) return { ...scene, frames, laidOut: true }

  // Перед ударом из связки руки уже частично вытянуты — тогда в самом ударе не нужно отходить
  for (let i = frames.length - 2; i >= 0; i--) {
    const [f, next] = [frames[i], frames[i + 1]]
    if (!touching(f, f.me, f.opp!, distance)) continue
    const patch: Partial<Frame> = {}
    for (const side of SIDES) {
      const [a, b] = [f[side]!, next[side]!]
      const back = a.pelvis[0] - b.pelvis[0]
      const wanted = raw[i + 1][side]!.pelvis[0] - raw[i][side]!.pelvis[0]
      if (!swaps(a, b) && wanted > -0.02 && back > 0.01) patch[side] = pullBack(a, back)
    }
    frames = frames.map((x, k) => (k === i ? { ...x, ...patch } : x))
  }

  const { at, extra } = solveOffsets(raw, frames, distance)
  const me = plantFeet(frames.map((f, i) => moveX(f.me, at('me', i))))
  const opp = plantFeet(frames.map((f, i) => moveX(f.opp!, at('opp', i))))
  return {
    ...scene,
    distance: distance + extra,
    frames: frames.map((f, i) => ({ ...f, me: me[i], opp: opp[i] })),
    laidOut: true
  }
}

const cache = new WeakMap<Scene, Scene>()

/** Сцена с расставленными шагами — в таком виде она и показывается */
export function layoutScene(scene: Scene): Scene {
  if (scene.laidOut) return scene
  let s = cache.get(scene)
  if (!s) {
    s = build(scene)
    cache.set(scene, s)
  }
  return s
}

/** Расстояние между точками отсчёта бойцов; 0 — боец один */
export const distanceOf = (scene: Scene) =>
  scene.frames[0].opp ? (layoutScene(scene).distance ?? DEFAULT_DISTANCE) : 0
