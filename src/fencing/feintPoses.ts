import { pose } from './poses'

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

  // Двойной финт поперечными ударами
  windRight: pose({ hilt: [0.06, 1.74, 0.3], pitch: 6, yaw: 150, roll: 90, lean: 2, torsoYaw: 30 }),
  showRight: pose({ leg: 'right', x: 0.22, hilt: [0.32, 1.78, 0], pitch: -2, yaw: 70, roll: 90, lean: 6, torsoYaw: 4 }),
  windLeft: pose({ leg: 'right', x: 0.28, hilt: [0.12, 1.76, -0.26], pitch: 6, yaw: -150, roll: -90, lean: 4, torsoYaw: -24 }),
  // Клинок возвращается направо уже после шага: правая нога остаётся впереди
  windRightAgain: pose({ leg: 'right', x: 0.28, hilt: [0.06, 1.74, 0.3], pitch: 6, yaw: 150, roll: 90, lean: 2, torsoYaw: 24 }),
  hitRight: pose({ leg: 'right', x: 0.45, z: 0.18, hilt: [0.42, 1.78, -0.04], pitch: -6, yaw: -16, roll: 90, lean: 8, torsoYaw: -16 }),
  // Противник закрывает то левую, то правую сторону головы
  oppCoverLeft: pose({ x: 0.06, hilt: [0.36, 1.62, -0.16], pitch: 80, yaw: -20, lean: 2, torsoYaw: -10 }),
  oppCoverRight: pose({ x: 0.06, hilt: [0.36, 1.62, 0.2], pitch: 80, yaw: 20, lean: 2, torsoYaw: 10 }),

  // Punta falsa Фиоре: показ среднего удара справа, клинок переходит на другую сторону, укол полумечом
  swingMezzano: pose({ leg: 'left', x: 0.12, hilt: [0.22, 1.56, 0.3], pitch: 16, yaw: 100, roll: 90, lean: 4, torsoYaw: 22 }),
  showMezzano: pose({ leg: 'right', x: 0.46, hilt: [0.52, 1.54, 0.165], pitch: 5, yaw: 6, roll: 90, lean: 8, torsoYaw: -4 }),
  oppCoverMezzano: pose({ x: 0.06, hilt: [0.36, 1.36, -0.2], pitch: 78, yaw: -10, lean: 2, torsoYaw: -8 }),
  // Меч отходит к правому боку, левая рука берёт клинок посередине
  halfTurn: pose({ leg: 'right', x: 0.52, hilt: [0.24, 1.28, 0.3], pitch: 9, yaw: -24, lean: 6, torsoYaw: 14, half: 1 }),
  halfThrust: pose({ leg: 'left', x: 0.96, z: -0.06, wide: 0.75, hilt: [0.35, 1.32, 0.33], pitch: 8, yaw: -18, lean: 14, torsoYaw: 20, half: 1 })
}
