import { inGuard, pose } from './poses'

/** Позы финтов — общие для иллюстраций и конструктора связок */
export const FE = {
  // Показ удара сверху: замах пошёл, но шага нет, вес сзади
  showHigh: pose({ leg: 'left', x: 0.12, hilt: [0.34, 1.72, 0.04], pitch: 58, lean: 6, torsoYaw: -2 }),
  // Противник поднимает клинок закрыть голову
  oppCoverHigh: pose({ x: 0.08, hilt: [0.32, 1.74, 0.02], pitch: 8, yaw: -75, roll: 90, lean: 2, torsoYaw: 8 }),
  // Клинок уходит вниз под его защиту
  dropLow: pose({ leg: 'left', x: 0.18, hilt: [0.2, 1.0, 0.2], pitch: -140, yaw: -10, torsoYaw: 20, lean: 6 }),
  // Настоящий удар снизу по рукам и корпусу
  hitLow: pose({ leg: 'right', x: 0.5, hilt: [0.52, 1.1, 0.06], pitch: 10, yaw: -6, lean: 12, torsoYaw: -6 }),
  // Настоящий удар сверху (после остановки)
  hitHigh: pose({ leg: 'right', x: 0.45, hilt: [0.56, 1.42, 0.02], pitch: -4, yaw: -8, lean: 12, torsoYaw: -8 }),

  // Двойной финт поперечными ударами
  windRight: pose({ hilt: [0.06, 1.74, 0.3], pitch: 6, yaw: 150, roll: 90, lean: 2, torsoYaw: 30 }),
  showRight: pose({ leg: 'right', x: 0.22, hilt: [0.32, 1.78, 0.16], pitch: -2, yaw: 70, roll: 90, lean: 6, torsoYaw: 4 }),
  windLeft: pose({ leg: 'right', x: 0.28, hilt: [0.12, 1.76, -0.26], pitch: 6, yaw: -150, roll: -90, lean: 4, torsoYaw: -24 }),
  hitRight: pose({ leg: 'right', x: 0.45, z: 0.18, hilt: [0.42, 1.78, 0.12], pitch: -6, yaw: -24, roll: 90, lean: 8, torsoYaw: -16 }),
  // Противник закрывает то левую, то правую сторону головы
  oppCoverLeft: pose({ x: 0.06, hilt: [0.36, 1.62, -0.16], pitch: 80, yaw: -20, lean: 2, torsoYaw: -10 }),
  oppCoverRight: pose({ x: 0.06, hilt: [0.36, 1.62, 0.2], pitch: 80, yaw: 20, lean: 2, torsoYaw: 10 }),

  // Противник не дождался удара и сам начинает замах
  oppWindUp: inGuard('vomTag', { x: 0.05 }),

  // Ложный укол Фиоре: показ укола, противник отбивает, клинок переходит на другую сторону
  showThrust: pose({ x: 0.22, hilt: [0.46, 1.3, 0.04], pitch: 4, lean: 10, torsoYaw: 4 }),
  oppBeat: pose({ leg: 'right', x: 0.22, hilt: [0.48, 1.24, -0.04], pitch: -22, yaw: 22, lean: 12, torsoYaw: 4 }),
  turnOver: pose({ leg: 'right', x: 0.28, hilt: [0.18, 1.7, -0.2], pitch: 118, yaw: -10, torsoYaw: -20, lean: 4 }),
  hitOtherSide: pose({ leg: 'left', x: 0.5, hilt: [0.52, 1.44, -0.06], pitch: -4, yaw: 12, lean: 12, torsoYaw: 10 })
}
