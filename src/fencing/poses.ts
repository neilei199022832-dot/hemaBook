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
  /** Полумеч: 1 — левая кисть держит клинок посередине */
  half?: number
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
    ...(p.half ? { half: p.half } : {}),
    lf: [legs.lf[0] * w + x, legs.lf[1] + z],
    rf: [legs.rf[0] * w + x, legs.rf[1] + z]
  }
}

/** Опорные положения меча (относительно центра стойки) */
export const GUARD = {
  vomTag: { hilt: [0.16, 1.74, 0.06] as Vec3, pitch: 104, yaw: 0, lean: 2 },
  vomTagShoulder: { hilt: [0.2, 1.52, 0.3] as Vec3, pitch: 108, yaw: 6, torsoYaw: 22, lean: 2 },
  ochs: { hilt: [0.46, 1.64, 0.28] as Vec3, pitch: -10, yaw: -12, torsoYaw: 22 },
  pflug: { hilt: [0.38, 1.0, 0.16] as Vec3, pitch: 24, yaw: -4, torsoYaw: 18 },
  alber: { hilt: [0.36, 0.86, 0.04] as Vec3, pitch: -42, yaw: -2, lean: 8 },
  langort: { hilt: [0.62, 1.34, 0.02] as Vec3, pitch: -4, yaw: 0, lean: 12, torsoYaw: 4 },
  zornhut: { hilt: [-0.02, 1.52, 0.24] as Vec3, pitch: 205, yaw: 8, torsoYaw: 30, lean: 0 },
  schrankhut: { hilt: [0.5, 0.92, 0.3] as Vec3, pitch: -52, yaw: -60, torsoYaw: 10, roll: 0 },
  /** Nebenhut (Мейер, 1570): левая нога впереди, меч у правого бока, остриё к земле и назад, навершие вверх */
  nebenhut: { hilt: [-0.02, 0.92, 0.28] as Vec3, pitch: -110, yaw: -4, torsoYaw: 28, lean: 2 },
  /** Wechsel (Мейер, 1570): правая нога впереди, руки вытянуты, остриё у земли сбоку (здесь справа) — так кончается удар сверху */
  wechsel: { leg: 'right', hilt: [0.52, 0.84, 0.3] as Vec3, pitch: -63, yaw: 20, lean: 6 },

  // ── Стойки Фиоре (poste) ──
  /** Posta di Donna: меч на правом плече, остриё назад-вверх */
  donna: { hilt: [0.04, 1.58, 0.3] as Vec3, pitch: 135, yaw: 8, torsoYaw: 30, lean: 0 },
  /** Posta di Donna la Sinestra: то же на левом плече */
  donnaLeft: { hilt: [0.04, 1.58, -0.26] as Vec3, pitch: 135, yaw: -8, torsoYaw: -20, lean: 0 },
  /** Posta di Finestra: рукоять у правого виска, остриё на противника */
  finestra: { hilt: [0.46, 1.6, 0.32] as Vec3, pitch: -12, yaw: -16, torsoYaw: 26, roll: 0 },
  /** Posta Longa: руки и остриё вытянуты вперёд */
  longa: { hilt: [0.6, 1.36, 0.02] as Vec3, pitch: -2, yaw: 0, lean: 12, torsoYaw: 4 },
  /** Tutta Porta di Ferro: рукоять у правого бедра, остриё вниз-вперёд влево */
  tuttaPorta: { hilt: [0.22, 0.92, 0.2] as Vec3, pitch: -40, yaw: 22, torsoYaw: 24, lean: 4 },
  /** Mezza Porta di Ferro: руки по центру внизу, остриё к земле перед собой */
  mezzaPorta: { hilt: [0.36, 0.9, 0.04] as Vec3, pitch: -36, yaw: 0, lean: 6 },
  /** Dente di Zenghiaro: руки у левого бедра, остриё вперёд-вниз */
  dente: { hilt: [0.2, 0.92, -0.14] as Vec3, pitch: -18, yaw: 12, torsoYaw: -14, lean: 6 },
  /** Posta Breve: руки у груди, остриё на противника */
  breve: { hilt: [0.3, 1.1, 0.06] as Vec3, pitch: 8, yaw: 0, lean: 4, torsoYaw: 10 },
  /** Coda Longa: меч сзади, остриё к земле */
  codaLonga: { hilt: [-0.02, 0.96, 0.28] as Vec3, pitch: -156, yaw: -4, torsoYaw: 30, lean: 2 },
  /** Posta di Bicorno: руки у груди, крестовина вертикально, остриё вперёд */
  bicorno: { hilt: [0.3, 1.36, 0.0] as Vec3, pitch: 6, yaw: 0, roll: 90, lean: 8, torsoYaw: 2 },
  /** Posta Frontale (Corona): клинок вертикально перед лицом */
  frontale: { hilt: [0.36, 1.58, 0.02] as Vec3, pitch: 76, yaw: 0, roll: 90, lean: 6, torsoYaw: 4 }
} satisfies Record<string, PoseInput>

export type GuardName = keyof typeof GUARD

/** Поза в стойке с возможными доработками */
export const inGuard = (name: GuardName, extra: Partial<PoseInput> = {}): Pose =>
  pose({ ...GUARD[name], ...extra })

/** Противник по умолчанию стоит в Pflug */
export const oppIdle = (extra: Partial<PoseInput> = {}) => inGuard('pflug', extra)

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

/**
 * Связка после Zornhau — общие позы сцен, эмулятора и конструктора связок (дистанция 2,3 м).
 * Удар идёт с правого плеча, поэтому клинок бойца касается чужого справа и остаётся с этой стороны.
 * Углы подобраны расчётом: клинки касаются, а не пересекаются. Менять позы — только парами.
 */
export const BIND = {
  /** Тот, кто ударил навстречу */
  striker: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.4, 0.02], pitch: 18, yaw: -1, roll: 20, lean: 10, torsoYaw: -8 }),
  /** Тот, чей удар сбит */
  bound: pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.42, 0.02], pitch: 22, yaw: -2, lean: 8, torsoYaw: -6 }),
  /** Он же, но сильно давит в связке */
  strong: pose({ leg: 'right', x: 0.25, hilt: [0.56, 1.42, 0.04], pitch: 18, yaw: -6, lean: 14, torsoYaw: -6 }),
  /** Укол из мягкой связки: остриё в лицо, клинок прикрывает от чужого */
  zornort: pose({ leg: 'right', x: 0.36, hilt: [0.55, 1.52, -0.02], pitch: 2, yaw: 1, lean: 14, torsoYaw: -8 }),
  /** Мягкий клинок уступил и отведён в сторону */
  deflected: pose({ leg: 'right', x: 0.2, hilt: [0.45, 1.46, 0.02], pitch: 22, yaw: 8, lean: 6, torsoYaw: -6 }),
  /** Навивание: рукоять поднята, клинок остаётся на чужом */
  wind: pose({ leg: 'right', x: 0.32, hilt: [0.45, 1.7, 0.02], pitch: -14, yaw: -1, roll: 90, lean: 10, torsoYaw: -4 }),
  /** Укол из навивания в лицо, контакт сохраняется */
  windHit: pose({ leg: 'right', x: 0.38, hilt: [0.55, 1.66, 0.02], pitch: -6, yaw: -2, roll: 90, lean: 14, torsoYaw: -4 })
}
