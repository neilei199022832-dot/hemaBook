import { pose } from './poses'
import { G } from './germanPoses'

/** Позы финтов — общие для иллюстраций и конструктора связок */
export const FE = {
  // Показ удара сверху: замах пошёл, но шага нет, вес сзади
  showHigh: pose({ leg: 'left', x: 0.12, hilt: [0.34, 1.72, 0.04], pitch: 58, lean: 6, torsoYaw: -2 }),
  // Противник поднимает клинок закрыть голову
  oppCoverHigh: pose({ x: 0.08, hilt: [0.32, 1.74, 0.02], pitch: 8, yaw: -75, roll: 90, lean: 2, torsoYaw: 8 }),
  // Удар отдёрнут: рукоять остаётся над головой, клинок уходит вправо-назад
  pullBack: pose({ leg: 'left', x: 0.18, hilt: [0.08, 1.76, 0.28], pitch: 6, yaw: 150, roll: -90, lean: 4, torsoYaw: 28 }),
  // Настоящий удар: Zwerchhau в нижнюю зону, рукоять закрывает голову
  hitLow: pose({ leg: 'right', x: 0.86, z: 0.16, hilt: [0.46, 1.6, -0.08], pitch: -31, yaw: -3.5, roll: -90, lean: 10, torsoYaw: -12 }),

  // Двойной финт. Показ: Zwerchhau справа в левую сторону головы, не доведён до цели
  windRight: G.zwerchWind,
  showRight: pose({ leg: 'right', x: 0.22, hilt: [0.32, 1.78, 0], pitch: -2, yaw: 70, roll: -90, lean: 6, torsoYaw: 4 }),
  // Дальше клинок идёт через верх: углы заданы «через спину» (pitch около 180), чтобы он не мотался перед противником
  windLeft: pose({ leg: 'right', x: 0.28, hilt: [0.12, 1.76, -0.26], pitch: 174, yaw: 30, roll: 90, lean: 4, torsoYaw: -24 }),
  // Прыжок левой к его правой стороне, Zwerchhau слева — в его защиту
  hitLeft: pose({ leg: 'left', x: 0.55, z: -0.24, hilt: [0.46, 1.72, 0.02], pitch: 184, yaw: 180, roll: 90, lean: 8, torsoYaw: 14 }),
  // Duplieren слева: короткое лезвие за его мечом
  duplLeft: pose({ leg: 'left', x: 0.84, z: -0.42, hilt: [0.5, 1.62, -0.11], pitch: 180.5, yaw: 210.5, roll: 270, lean: 10, torsoYaw: 20 }),
  // Противник закрывает левую сторону головы, потом правую; под ударом его клинок чуть доворачивается
  oppCoverLeft: pose({ x: 0.06, hilt: [0.36, 1.62, -0.16], pitch: 80, yaw: -20, lean: 2, torsoYaw: -10 }),
  oppCoverRight: pose({ x: 0.06, hilt: [0.38, 1.5, 0.19], pitch: 80, yaw: 20, lean: 2, torsoYaw: 10 }),
  oppCoverTurned: pose({ x: 0.06, hilt: [0.38, 1.5, 0.2], pitch: 80, yaw: 10, lean: 2, torsoYaw: 10 }),

  // Punta falsa Фиоре: показ среднего удара справа, клинок переходит на другую сторону, укол полумечом
  swingMezzano: pose({ leg: 'left', x: 0.12, hilt: [0.22, 1.56, 0.3], pitch: 16, yaw: 100, roll: 90, lean: 4, torsoYaw: 22 }),
  showMezzano: pose({ leg: 'right', x: 0.46, hilt: [0.52, 1.54, 0.155], pitch: 5, yaw: 5, roll: 90, lean: 8, torsoYaw: -4 }),
  oppCoverMezzano: pose({ x: 0.06, hilt: [0.36, 1.36, -0.2], pitch: 78, yaw: -10, lean: 2, torsoYaw: -8 }),
  // Меч отходит к правому боку, левая рука берёт клинок посередине
  halfTurn: pose({ leg: 'right', x: 0.52, hilt: [0.24, 1.28, 0.3], pitch: 9, yaw: -24, lean: 6, torsoYaw: 14, half: 1 }),
  halfThrust: pose({ leg: 'left', x: 0.96, z: -0.06, wide: 0.75, hilt: [0.35, 1.32, 0.33], pitch: 8, yaw: -18, lean: 14, torsoYaw: 20, half: 1 })
}
