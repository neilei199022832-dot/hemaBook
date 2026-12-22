import type { Pose, Vec3 } from './types'
import { solveSkeleton } from './rig'
import { DEG, dot, len, sub } from './math'

/**
 * Удар доводится на вытянутых руках: дистанцию до цели закрывают руки, а не лишний шаг.
 * Для кадров с попаданием клинок остаётся там, где он попадает, а корпус и ноги
 * отодвигаются назад, пока правая рука почти не выпрямится. Так меч приходит в ту же
 * точку, но с максимальной дистанции — как и учат во всех школах.
 */

/** Угол в локте, градусы (180 — рука прямая) */
function elbowAngle(sh: Vec3, el: Vec3, wr: Vec3) {
  const a = sub(sh, el)
  const b = sub(wr, el)
  const c = dot(a, b) / (len(a) * len(b) || 1)
  return Math.acos(Math.max(-1, Math.min(1, c))) / DEG
}

/** Правая (ведущая) рука почти прямая; левая у навершия остаётся чуть согнутой */
const RIGHT_TARGET = 166
const LEFT_LIMIT = 172
const MAX_SHIFT = 0.45
const STEP = 0.01

const shiftBack = (p: Pose, d: number): Pose => ({
  ...p,
  pelvis: [p.pelvis[0] - d, p.pelvis[1], p.pelvis[2]],
  lf: [p.lf[0] - d, p.lf[1]],
  rf: [p.rf[0] - d, p.rf[1]]
})

/** Насколько руки достают до рукояти (кисти на месте хвата) */
function reaches(p: Pose) {
  const sk = solveSkeleton(p)
  const hR = len(sub(sk.handR, sk.hilt)) - 0.045
  const hL = len(sub(sk.handL, sk.gripL))
  return {
    ok: Math.abs(hR) < 0.012 && Math.abs(hL) < 0.012,
    right: elbowAngle(sk.shoulderR, sk.elbowR, sk.wristR),
    left: elbowAngle(sk.shoulderL, sk.elbowL, sk.wristL)
  }
}

/** Поза удара с вытянутыми руками: корпус отходит назад, меч остаётся на месте */
export function extendArms(p: Pose): Pose {
  // В полумече руки согнуты: меч держат коротко, а достают шагом
  if (p.half) return p
  const start = reaches(p)
  if (!start.ok || start.right >= RIGHT_TARGET) return p
  // Грубый шаг до первого положения, где рука выпрямилась или перестала доставать…
  let lo = 0
  let hi = -1
  for (let d = STEP; d <= MAX_SHIFT + 1e-9; d += STEP) {
    const r = reaches(shiftBack(p, d))
    if (!r.ok || r.left > LEFT_LIMIT || r.right >= RIGHT_TARGET) {
      hi = d
      break
    }
    lo = d
  }
  if (hi < 0) return shiftBack(p, lo)
  // …и уточнение делением пополам: у почти прямой руки угол меняется быстро
  for (let i = 0; i < 7; i++) {
    const mid = (lo + hi) / 2
    const r = reaches(shiftBack(p, mid))
    if (!r.ok || r.left > LEFT_LIMIT || r.right > RIGHT_TARGET) hi = mid
    else lo = mid
  }
  return shiftBack(p, lo)
}

/**
 * Отодвигает корпус назад не больше чем на max, пока руки достают до меча: клинок остаётся
 * на месте, локти разгибаются. Нужно в связке перед ударом.
 */
export function pullBack(p: Pose, max: number): Pose {
  let best = p
  for (let d = STEP; d < max + STEP; d += STEP) {
    const next = shiftBack(p, Math.min(d, max))
    const r = reaches(next)
    if (!r.ok || r.left > LEFT_LIMIT || r.right > RIGHT_TARGET) break
    best = next
  }
  return best
}
