import type { Pose, Vec2 } from './types'
import { BODY } from './rig'
import { DEG, lerp } from './math'

/**
 * Работа ног между двумя кадрами: одна стопа всегда на земле, таз идёт за стопами
 * и приседает в длинном шаге.
 */

/** Стопа, сдвинутая меньше чем на это расстояние, доворачивается без подъёма, метры */
const SLIDE = 0.06
/** Самый длинный подшаг без смены ног, метры: дальше стойка растянулась бы в шпагат */
const MAX_GATHER = 0.36
/**
 * Время шага: постоянная часть и прибавка на метр пути стопы, секунды. Даже короткий подшаг занимает
 * около четверти секунды: быстрее вес с ноги на ногу не перенести
 */
const STEP_BASE = 0.22
const STEP_PER_METER = 0.32

const dist = (p: Vec2, q: Vec2) => Math.hypot(p[0] - q[0], p[1] - q[1])
const lerp2 = (a: Vec2, b: Vec2, t: number): Vec2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]
/** Мягче, чем ход клинка: тело не разгоняется так резко */
const easeBody = (t: number) => (1 - Math.cos(Math.PI * t)) / 2

/** Меньше этого времени на переставление стоп не уйдёт, секунды */
export function stepTime(a?: Pose, b?: Pose): number {
  if (!a || !b) return 0
  return [dist(a.lf, b.lf), dist(a.rf, b.rf)]
    .filter((d) => d > SLIDE)
    .reduce((s, d) => s + STEP_BASE * gathers(a, b) + STEP_PER_METER * d, 0)
}

/** На сколько подшагов делится переход: длинный путь без смены ног — несколько коротких */
function gathers(a: Pose, b: Pose) {
  const dl = dist(a.lf, b.lf)
  const dr = dist(a.rf, b.rf)
  const swap = a.lf[0] >= a.rf[0] !== b.lf[0] >= b.rf[0]
  return swap || dl <= SLIDE || dr <= SLIDE ? 1 : Math.min(4, Math.ceil(Math.max(dl, dr) / MAX_GATHER))
}

export interface StepState {
  lf: Vec2
  rf: Vec2
  lift: [number, number]
  /** Доля пути таза, 0…1 */
  body: number
}

/**
 * Положение стоп в момент t (0…1). Если переставляются обе, они шагают по очереди. Первой идёт та,
 * что дальше продвигается в сторону шага; при равном пути — передняя на шаге вперёд и задняя
 * на шаге назад.
 */
export function stepAt(a: Pose, b: Pose, t: number): StepState {
  const dl = dist(a.lf, b.lf)
  const dr = dist(a.rf, b.rf)
  const n = gathers(a, b)
  const both = dl > SLIDE && dr > SLIDE
  const dir = b.pelvis[0] - a.pelvis[0] > 0.02 ? 1 : -1
  const lead = (b.lf[0] - a.lf[0] - (b.rf[0] - a.rf[0])) * dir
  const leftFirst = Math.abs(lead) > 0.02 ? lead > 0 : (a.lf[0] - a.rf[0]) * dir > 0
  // Доля времени первой стопы — по времени её шага
  const cost = (d: number) => STEP_BASE * n + STEP_PER_METER * d
  const part = cost(leftFirst ? dl : dr) / (cost(dl) + cost(dr))

  /** Пройденная доля пути стопы и фаза её текущего шага */
  const foot = (d: number, first: boolean) => {
    const cycle = Math.min(n - 1, Math.floor(t * n))
    const u = t * n - cycle
    const [from, to] = !both ? [0, 1] : first ? [0, part] : [part, 1]
    const k = Math.min(1, Math.max(0, (u - from) / (to - from)))
    return {
      done: (cycle + easeBody(k)) / n,
      lift: d > SLIDE ? Math.sin(Math.PI * k) ** 2 * Math.min(0.12, (d / n) * 0.3) : 0
    }
  }
  const l = foot(dl, leftFirst)
  const r = foot(dr, !leftFirst)
  const total = dl + dr
  return {
    lf: lerp2(a.lf, b.lf, l.done),
    rf: lerp2(a.rf, b.rf, r.done),
    lift: [l.lift, r.lift],
    // Таз идёт ровно и лишь немного подстраивается под стопы — иначе он толкался бы на каждом шаге
    body: total > 0.12 ? lerp(easeBody(t), (l.done * dl + r.done * dr) / total, 0.25) : easeBody(t)
  }
}

/** Длина почти прямой ноги: полностью колено в шаге не выпрямляется */
const LEG = (BODY.thigh + BODY.shin) * 0.99
/** Ширина сглаживания приседа, метры */
const SOFT = 0.06

/** Минимум без излома: таз опускается и поднимается плавно */
const softMin = (a: number, b: number) => {
  const h = Math.max(0, SOFT - Math.abs(a - b)) / SOFT
  return Math.min(a, b) - (h * h * SOFT) / 4
}

/** На столько таз проседает и в обычной стойке: меч за этим не идёт, метры */
const SLACK = 0.02

/**
 * В длинном шаге таз приседает настолько, чтобы обе ноги доставали до своих стоп.
 * Вместе с телом опускается и меч — иначе вытянутые руки отрывались бы от рукояти.
 */
export function settle(p: Pose): Pose {
  const th = p.torsoYaw * DEG * 0.5
  const top = (foot: Vec2, side: number) => {
    const x = p.pelvis[0] - Math.sin(th) * BODY.hipHalf * side - foot[0]
    const z = p.pelvis[2] + Math.cos(th) * BODY.hipHalf * side - foot[1]
    return BODY.footY + Math.sqrt(Math.max(0, LEG * LEG - x * x - z * z))
  }
  const y = softMin(softMin(p.pelvis[1], top(p.lf, -1)), top(p.rf, 1))
  const drop = Math.max(0, p.pelvis[1] - y - SLACK)
  return { ...p, pelvis: [p.pelvis[0], y, p.pelvis[2]], hilt: [p.hilt[0], p.hilt[1] - drop, p.hilt[2]] }
}
