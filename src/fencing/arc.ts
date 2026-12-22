import type { Pose, Vec3 } from './types'
import { add, len, mul, norm, sub } from './math'
import { BODY, solveSkeleton, wristAngle, type Skeleton } from './rig'

/**
 * Дуга рукояти в переходе. Между двумя верными позами рукоять по прямой может пройти так близко
 * к телу, что кисть сломается. Тогда путь слегка выгибается — вперёд, вверх, вниз или вбок.
 * Начало и конец перехода остаются на месте.
 */

/** Предел угла кисти в движении, градусы: с запасом до порога проверки (125) */
const WRIST = 122
/** Насколько дуга может увеличить самое большое смещение локтя между соседними точками, метры */
const JERK = 0.02
/** Кисть обязана доставать до рукояти, метры */
const REACH = 0.01
/** На сколько движок может отодвинуть меч от тела, если рукоять задела голову или корпус, метры */
const PUSH = 0.03
const SAMPLES = 32
const ORDER = Array.from({ length: SAMPLES + 1 }, (_, i) => i).sort((a, b) => Math.abs(a - SAMPLES / 2) - Math.abs(b - SAMPLES / 2))
const SIZES = [0.05, 0.1, 0.15, 0.2, 0.25, 0.3]
const DIRECTIONS: Vec3[] = []
for (const x of [0, 1])
  for (const y of [-1, 0, 1])
    for (const z of [-1, 0, 1]) if (x || y || z) DIRECTIONS.push(norm([x, y, z]))

/** Поза перехода в момент t (0…1) при заданном выгибе */
export type Move = (t: number, arc: Vec3) => Pose

const wrists = (s: Skeleton) => Math.max(wristAngle(s.elbowL, s.wristL, s.dir), wristAngle(s.elbowR, s.wristR, s.dir))
/** На сколько кисть не дотянулась до своего места на рукояти */
const gap = (s: Skeleton) => Math.max(len(sub(s.handR, add(s.hilt, mul(s.dir, -BODY.gripR)))), len(sub(s.handL, s.gripL)))

interface Limits {
  wrist: number
  jerk: number
  reach: number
  push: number
}

/** Худшие значения на пути; undefined — путь вышел за limits, дальше его не считаем */
function measure(move: Move, arc: Vec3, limits?: Limits): Limits | undefined {
  const worst: Limits = { wrist: 0, jerk: 0, reach: 0, push: 0 }
  const seen: (Skeleton | undefined)[] = []
  // Сначала середина: кисть обычно ломается там, и негодный путь отсеивается сразу
  for (const i of ORDER) {
    const p = move(i / SAMPLES, arc)
    const s = solveSkeleton(p)
    seen[i] = s
    worst.push = Math.max(worst.push, len(sub(s.hilt, p.hilt)))
    worst.wrist = Math.max(worst.wrist, wrists(s))
    worst.reach = Math.max(worst.reach, gap(s))
    for (const n of [seen[i - 1], seen[i + 1]])
      if (n) worst.jerk = Math.max(worst.jerk, len(sub(s.elbowL, n.elbowL)), len(sub(s.elbowR, n.elbowR)))
    if (limits && (worst.wrist >= limits.wrist || worst.jerk > limits.jerk || worst.reach > limits.reach || worst.push > limits.push)) return undefined
  }
  return worst
}

/** Наименьший выгиб, при котором кисти целы; undefined — прямой путь годится или лучше не стало */
export function findArc(move: Move): Vec3 | undefined {
  const none: Vec3 = [0, 0, 0]
  const ends = Math.max(wrists(solveSkeleton(move(0, none))), wrists(solveSkeleton(move(1, none))))
  // Сломана сама поза (например, показ ошибки) — дуга не поможет
  if (ends > WRIST + 3) return undefined
  const goal = Math.max(WRIST, ends + 0.5)
  const straight = measure(move, none)!
  if (straight.wrist <= goal) return undefined
  const limits = { wrist: straight.wrist - 2, jerk: straight.jerk + JERK, reach: Math.max(REACH, straight.reach), push: Math.max(PUSH, straight.push) }
  let best: Vec3 | undefined
  for (const size of SIZES)
    for (const d of DIRECTIONS) {
      const arc = mul(d, size)
      const m = measure(move, arc, limits)
      if (!m) continue
      best = arc
      if (m.wrist <= goal) return best
      limits.wrist = m.wrist
    }
  return best
}
