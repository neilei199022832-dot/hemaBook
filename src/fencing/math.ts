import type { Vec3 } from './types'

export const DEG = Math.PI / 180

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]
]
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2])
export const norm = (a: Vec3): Vec3 => {
  const l = len(a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t)
]

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Поворот вектора v вокруг единичной оси k на угол a (Родриг) */
export function rotateAround(v: Vec3, k: Vec3, a: number): Vec3 {
  const c = Math.cos(a)
  const s = Math.sin(a)
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)))
}

/**
 * Двухзвенная IK: от корня root к цели target звеньями l1, l2.
 * pole — направление, куда «смотрит» сустав (колено, локоть).
 */
export function solveTwoBone(root: Vec3, target: Vec3, l1: number, l2: number, pole: Vec3) {
  const toT = sub(target, root)
  let d = len(toT)
  const dir = norm(toT)
  d = Math.min(d, l1 + l2 - 1e-4)
  d = Math.max(d, Math.abs(l1 - l2) + 1e-4)
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along))
  let p = sub(pole, mul(dir, dot(pole, dir)))
  if (len(p) < 1e-6) p = [0, -1, 0]
  p = norm(p)
  const joint = add(add(root, mul(dir, along)), mul(p, h))
  const end = add(root, mul(dir, d))
  return { joint, end }
}
