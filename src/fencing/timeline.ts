import { layoutScene } from './layout'
import type { Frame, Pose, Scene, Vec2, Vec3 } from './types'
import { findArc } from './arc'
import { settle, stepAt, stepTime } from './steps'
import { add, easeInOut, lerp, lerp3, mul, sub } from './math'

const DEFAULT_DUR = 0.6
const DEFAULT_HOLD = 0.45
const RETURN_DUR = 0.8
const END_PAUSE = 0.5
/**
 * Ход клинка в долгом переходе, секунды. Если ногам нужно больше, боец сначала сближается в стойке,
 * а удар идёт с обычной скоростью и заканчивается вместе с последним шагом
 */
const BLADE_TIME = 0.58
/** Большой круг клинка требует больше времени: градусов в секунду в среднем за ход */
const BLADE_TURN = 250

export interface Sample {
  me: Pose
  opp?: Pose
  meLift: [number, number]
  oppLift: [number, number]
  /** Индекс кадра, к которому идёт/в котором стоит сцена (для подписи) */
  frame: number
  /** Секунды с момента прихода в кадр frame (−1 — ещё в пути) */
  sinceArrival: number
}

interface Segment {
  from: number
  to: number
  start: number
  move: number
  hold: number
  /** Какую долю перехода, считая с конца, движутся корпус, руки и клинок; ноги идут весь переход */
  blade: number
  /** Выгиб пути рукояти, при котором кисти не ломаются (см. arc.ts) */
  arc?: { me?: Vec3; opp?: Vec3 }
}

function buildSegments(scene: Scene) {
  // Шаги и вытянутые руки в ударах расставляет layout.ts
  const f = layoutScene(scene).frames
  const segs: Segment[] = [{ from: 0, to: 0, start: 0, move: 0, hold: f[0].hold ?? DEFAULT_HOLD, blade: 1 }]
  let time = segs[0].hold
  /** Переход не короче, чем нужно ногам */
  const moveTime = (a: Frame, b: Frame, dur: number) =>
    scene.seamless ? dur : Math.max(dur, stepTime(a.me, b.me), stepTime(a.opp, b.opp))
  const turnTime = (a?: Pose, b?: Pose) =>
    a && b ? Math.max(Math.abs(lerpAngle(a.pitch, b.pitch, 1) - a.pitch), Math.abs(lerpAngle(a.yaw, b.yaw, 1) - a.yaw)) / BLADE_TURN : 0
  const bladeOf = (a: Frame, b: Frame, dur: number, move: number) =>
    Math.min(1, Math.max(dur, BLADE_TIME, turnTime(a.me, b.me), turnTime(a.opp, b.opp)) / move)
  for (let i = 1; i < f.length; i++) {
    const dur = f[i].dur ?? DEFAULT_DUR
    const move = moveTime(f[i - 1], f[i], dur)
    const hold = f[i].hold ?? DEFAULT_HOLD
    segs.push({ from: i - 1, to: i, start: time, move, hold, blade: bladeOf(f[i - 1], f[i], dur, move) })
    time += move + hold
  }
  if (f.length > 1) {
    // Бесшовный цикл (мельница): последний кадр плавно переходит в первый без паузы
    const move = scene.seamless ? (f[0].dur ?? DEFAULT_DUR) : moveTime(f[f.length - 1], f[0], RETURN_DUR)
    const hold = scene.seamless ? 0 : END_PAUSE
    // Возврат в начало — не удар: клинок идёт не спеша, вместе с ногами
    segs.push({ from: f.length - 1, to: 0, start: time, move, hold, blade: 1 })
    time += move + hold
  }
  for (const s of segs) {
    if (!s.move) continue
    const [a, b] = [f[s.from], f[s.to]]
    const arcOf = (p?: Pose, q?: Pose) => (p && q && p !== q ? findArc((t, arc) => movePose(p, q, t, s.blade, arc).pose) : undefined)
    s.arc = { me: arcOf(a.me, b.me), opp: arcOf(a.opp, b.opp) }
  }
  return { segs, total: time, frames: f }
}

const cache = new WeakMap<Scene, ReturnType<typeof buildSegments>>()
export function segmentsOf(scene: Scene) {
  let s = cache.get(scene)
  if (!s) {
    s = buildSegments(scene)
    cache.set(scene, s)
  }
  return s
}

export const sceneDuration = (scene: Scene) => segmentsOf(scene).total

const lerp2 = (a: Vec2, b: Vec2, t: number): Vec2 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]

/**
 * Интерполяция угла. Обычно — как есть (так задаются дуги больше 180°, например замах из Zornhut).
 * Если разница больше полного оборота, она сводится к ближайшей: это нужно после непрерывного
 * вращения (мельница), чтобы клинок не прокручивался назад лишние обороты.
 */
const lerpAngle = (a: number, b: number, t: number) => {
  let d = b - a
  if (Math.abs(d) > 360) d = ((((d + 180) % 360) + 360) % 360) - 180
  return a + d * t
}

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return {
    pelvis: lerp3(a.pelvis, b.pelvis, t),
    torsoYaw: lerp(a.torsoYaw, b.torsoYaw, t),
    lean: lerp(a.lean, b.lean, t),
    hilt: lerp3(a.hilt, b.hilt, t),
    pitch: lerpAngle(a.pitch, b.pitch, t),
    yaw: lerpAngle(a.yaw, b.yaw, t),
    roll: lerp(a.roll ?? 0, b.roll ?? 0, t),
    half: lerp(a.half ?? 0, b.half ?? 0, t),
    lf: lerp2(a.lf, b.lf, t),
    rf: lerp2(a.rf, b.rf, t)
  }
}

/** Поза и подъём стоп в момент raw (0…1) перехода; blade — доля хода клинка, arc — выгиб пути рукояти в середине */
function movePose(a: Pose, b: Pose, raw: number, blade: number, arc?: Vec3) {
  const e = easeInOut(Math.max(0, 1 - (1 - raw) / blade))
  const { lift, body, ...feet } = stepAt(a, b, raw)
  // Тело идёт за стопами, а меч относительно тела — по своей, более резкой кривой
  const pelvis = lerp3(a.pelvis, b.pelvis, body)
  const path = add(pelvis, lerp3(sub(a.hilt, a.pelvis), sub(b.hilt, b.pelvis), e))
  const hilt = arc ? add(path, mul(arc, 4 * e * (1 - e))) : path
  return { pose: settle({ ...lerpPose(a, b, e), ...feet, pelvis, hilt }), lift }
}

export function samplePose(scene: Scene, time: number): Sample {
  const { segs, total, frames: f } = segmentsOf(scene)
  const t = ((time % total) + total) % total

  let seg = segs[0]
  for (const s of segs) if (t >= s.start) seg = s

  const local = t - seg.start
  const raw = seg.move > 0 ? Math.min(1, local / seg.move) : 1
  const A = f[seg.from]
  const B = f[seg.to]

  const me = movePose(A.me, B.me, raw, seg.blade, seg.arc?.me)
  const opp = A.opp && B.opp ? movePose(A.opp, B.opp, raw, seg.blade, seg.arc?.opp) : undefined
  return {
    me: me.pose,
    opp: opp?.pose ?? B.opp,
    meLift: me.lift,
    oppLift: opp?.lift ?? [0, 0],
    frame: seg.to,
    sinceArrival: raw >= 1 ? local - seg.move : -1
  }
}

/** Момент времени, когда сцена стоит в кадре i (для постера) */
export function timeOfFrame(scene: Scene, i: number) {
  const { segs } = segmentsOf(scene)
  const s = segs.find((x) => x.to === i && x.from === Math.max(0, i - 1))
  return s ? s.start + s.move + 0.001 : 0
}
