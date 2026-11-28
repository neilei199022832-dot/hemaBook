import type { Pose, Vec2, Vec3 } from './types'

/** Готовые стойки ног: левая или правая нога впереди */
const LEGS = {
  left: { lf: [0.32, -0.1] as Vec2, rf: [-0.33, 0.14] as Vec2, torsoYaw: 12 },
  right: { lf: [-0.33, -0.14] as Vec2, rf: [0.32, 0.1] as Vec2, torsoYaw: -12 }
}

export interface PoseInput {
  /** Какая нога впереди */
  leg?: 'left' | 'right'
  /** Смещение всей стойки вперёд (шаг), метры */
  x?: number
  /** Смещение вбок (уход с линии), метры: + вправо */
  z?: number
  hilt: Vec3
  pitch: number
  yaw?: number
  roll?: number
  lean?: number
  torsoYaw?: number
  /** Высота таза */
  height?: number
  /** Ширина шага (множитель расстояния между стопами) */
  wide?: number
}

/**
 * Собирает позу из стойки ног и положения меча.
 * hilt задаётся относительно центра стойки (до сдвига x/z).
 */
export function pose(p: PoseInput): Pose {
  const legs = LEGS[p.leg ?? 'left']
  const x = p.x ?? 0
  const z = p.z ?? 0
  const w = p.wide ?? 1
  const lean = p.lean ?? 6
  return {
    pelvis: [x + lean * 0.004, p.height ?? 0.84, z + 0.02],
    torsoYaw: p.torsoYaw ?? legs.torsoYaw,
    lean,
    hilt: [p.hilt[0] + x, p.hilt[1], p.hilt[2] + z],
    pitch: p.pitch,
    yaw: p.yaw ?? 0,
    roll: p.roll ?? 0,
    lf: [legs.lf[0] * w + x, legs.lf[1] + z],
    rf: [legs.rf[0] * w + x, legs.rf[1] + z]
  }
}

/** Опорные положения меча (относительно центра стойки) */
export const GUARD = {
  neutral: { hilt: [0.33, 1.02, 0.08] as Vec3, pitch: 30, yaw: -5 },
  vomTag: { hilt: [0.02, 1.78, 0.06] as Vec3, pitch: 98, yaw: 0, lean: 2 },
  vomTagShoulder: { hilt: [0.02, 1.48, 0.24] as Vec3, pitch: 112, yaw: 6, torsoYaw: 22, lean: 2 },
  ochs: { hilt: [0.16, 1.6, 0.2] as Vec3, pitch: -10, yaw: -12, torsoYaw: 22 },
  pflug: { hilt: [0.2, 1.0, 0.2] as Vec3, pitch: 24, yaw: -12, torsoYaw: 18 },
  alber: { hilt: [0.36, 0.86, 0.04] as Vec3, pitch: -42, yaw: -2, lean: 8 },
  langort: { hilt: [0.62, 1.34, 0.02] as Vec3, pitch: -4, yaw: 0, lean: 12, torsoYaw: 4 },
  zornhut: { hilt: [-0.02, 1.52, 0.24] as Vec3, pitch: 205, yaw: 8, torsoYaw: 30, lean: 0 },
  schrankhut: { hilt: [0.28, 1.12, 0.26] as Vec3, pitch: -42, yaw: -52, torsoYaw: 10, roll: 0 },
  nebenhut: { hilt: [-0.02, 0.98, 0.28] as Vec3, pitch: -152, yaw: -4, torsoYaw: 28, lean: 2 },
  wechsel: { hilt: [0.06, 0.92, 0.22] as Vec3, pitch: -138, yaw: -10, torsoYaw: 20, lean: 4 }
} satisfies Record<string, Omit<PoseInput, 'leg'>>

export type GuardName = keyof typeof GUARD

/** Поза в стойке с возможными доработками */
export const inGuard = (name: GuardName, extra: Partial<PoseInput> = {}): Pose =>
  pose({ ...GUARD[name], ...extra })

/** Противник в нейтральной средней стойке */
export const oppIdle = (extra: Partial<PoseInput> = {}) => inGuard('neutral', extra)

/**
 * Мельница (восьмёрка перед собой): шесть фаз одного оборота.
 * Угол клинка (pitch) растёт непрерывно — каждая фаза продолжает вращение предыдущей.
 * advance — со шагом на каждый удар (true) или на месте (false).
 */
export function millPhases(x = 0, advance = false) {
  const step = advance ? 0.3 : 0
  const legR = advance ? 'right' : 'left'
  return {
    /** Удар справа сверху по диагонали */
    cutR: pose({ leg: legR, x: x + step, hilt: [0.42, 1.36, 0.02], pitch: -22, yaw: -30, roll: 30, lean: 8, torsoYaw: -8 }),
    /** Клинок уходит назад мимо левого бедра */
    backL: pose({ leg: legR, x: x + step, hilt: [0.3, 1.45, -0.06], pitch: -140, yaw: 40, roll: 30, lean: 4, torsoYaw: -16 }),
    /** Клинок поднимается над левым плечом */
    upL: pose({ leg: legR, x: x + step, hilt: [0.16, 1.62, -0.08], pitch: -250, yaw: 40, roll: -30, lean: 2, torsoYaw: -20 }),
    /** Удар слева сверху по диагонали */
    cutL: pose({ leg: 'left', x: x + 2 * step, hilt: [0.42, 1.36, -0.02], pitch: -380, yaw: 30, roll: -30, lean: 8, torsoYaw: 10 }),
    /** Клинок уходит назад мимо правого бедра */
    backR: pose({ leg: 'left', x: x + 2 * step, hilt: [0.3, 1.45, 0.1], pitch: -500, yaw: -40, roll: -30, lean: 4, torsoYaw: 18 }),
    /** Клинок поднимается над правым плечом — и снова удар */
    upR: pose({ leg: 'left', x: x + 2 * step, hilt: [0.14, 1.62, 0.2], pitch: -610, yaw: -40, roll: 30, lean: 2, torsoYaw: 22 })
  }
}
