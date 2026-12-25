import type { HitZone, Pose, Vec3 } from './types'
import { BODY, TORSO, solveSkeleton, type Skeleton } from './rig'
import { add, dot, len, mul, sub } from './math'

/**
 * Касание. В кадре с попаданием клинок обязан дойти до цели: высоту, сторону и угол удара задаёт поза,
 * а сколько не хватило или было лишнего по дистанции, считается здесь — это длина шага (см. layout.ts).
 */

/** На сколько клинок заходит за поверхность тела: лезвие лежит на цели, а не висит перед ней, метры */
const DEPTH = 0.02
/** Удар сбоку скользит по поверхности: дальше этого после первого касания боец не подходит, метры */
const PAST = 0.08
/** Насколько боец может подойти или отступить ради касания, метры */
const FORWARD = 0.6
const BACK = 0.4
const STEP = 0.02
/** Рабочая часть клинка начинается отсюда: удар гардой — не удар */
const WORKING_PART = 0.25

interface Capsule {
  a: Vec3
  b: Vec3
  r: number
}

/** Тело как цель: что входит в каждую зону */
function zoneOf(sk: Skeleton, zone: HitZone): Capsule[] {
  const at = (a: Vec3, b: Vec3, r: number): Capsule => ({ a, b, r })
  if (zone === 'head') return [at(sk.head, sk.head, BODY.headR), at(sk.neck, sk.head, 0.06)]
  if (zone === 'arms')
    return [
      at(sk.elbowL, sk.wristL, 0.045),
      at(sk.elbowR, sk.wristR, 0.045),
      at(sk.handL, sk.handL, 0.05),
      at(sk.handR, sk.handR, 0.05)
    ]
  return [
    at(sk.pelvis, sk.chest, TORSO.waistHalf),
    at(sk.shoulderL, sk.shoulderL, 0.08),
    at(sk.shoulderR, sk.shoulderR, 0.08)
  ]
}

/** Расстояние между отрезками: перебор по клинку, точная проекция на кость */
function segmentGap(a0: Vec3, a1: Vec3, b0: Vec3, b1: Vec3) {
  const bone = sub(b1, b0)
  const l2 = dot(bone, bone)
  let best = Infinity
  for (let i = 0; i <= 40; i++) {
    const p = add(a0, mul(sub(a1, a0), i / 40))
    const t = l2 ? Math.max(0, Math.min(1, dot(sub(p, b0), bone) / l2)) : 0
    best = Math.min(best, len(sub(p, add(b0, mul(bone, t)))))
  }
  return best
}

/** Зазор между клинком бьющего и зоной тела другого бойца, метры; отрицательный — клинок на теле */
export function hitGap(hitter: Pose, target: Pose, distance: number, zone: HitZone, dx = 0) {
  return gapAt(solveSkeleton(hitter), zoneOf(solveSkeleton(target), zone), distance, dx)
}

function gapAt(me: Skeleton, zone: Capsule[], distance: number, dx: number) {
  const world = (p: Vec3): Vec3 => [distance - p[0], p[1], -p[2]]
  const move = (p: Vec3): Vec3 => [p[0] + dx, p[1], p[2]]
  const from = move(add(me.hilt, mul(me.dir, BODY.blade * WORKING_PART)))
  const tip = move(me.tip)
  return Math.min(...zone.map((c) => segmentGap(from, tip, world(c.a), world(c.b)) - c.r))
}

/**
 * На сколько сдвинуть бьющего вперёд (+) или назад (−), чтобы клинок коснулся цели.
 * Берётся самое дальнее положение, где касание уже есть: удар приходит на полной длине.
 */
export function contactShift(hitter: Pose, target: Pose, distance: number, zone: HitZone): number {
  const me = solveSkeleton(hitter)
  const caps = zoneOf(solveSkeleton(target), zone)
  const gap = (dx: number) => gapAt(me, caps, distance, dx)
  /** Точное положение между lo и hi, где зазор становится меньше level */
  const refine = (lo: number, hi: number, level: number) => {
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2
      if (gap(mid) > level) lo = mid
      else hi = mid
    }
    return hi
  }
  let nearest = { dx: 0, gap: Infinity }
  let touch: number | undefined
  for (let dx = -BACK; dx <= FORWARD + 1e-9; dx += STEP) {
    const g = gap(dx)
    if (g < nearest.gap) nearest = { dx, gap: g }
    if (g > 0) continue
    touch ??= refine(dx - STEP, dx, 0)
    if (g <= -DEPTH) return Math.min(touch + PAST, refine(dx - STEP, dx, -DEPTH))
    if (dx >= touch + PAST) return touch + PAST
  }
  // Клинок прошёл вскользь — останавливаемся чуть дальше первого касания; мимо — в ближайшем положении
  return touch !== undefined ? Math.min(FORWARD, touch + PAST) : nearest.dx
}
