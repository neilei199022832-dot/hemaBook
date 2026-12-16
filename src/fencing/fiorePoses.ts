import { inGuard, pose } from './poses'

/** Позы приёмов Фиоре — общие для иллюстраций и конструктора связок */
export const F = {
  // Удары
  fendenteHit: pose({ leg: 'right', x: 0.45, hilt: [0.56, 1.42, 0.02], pitch: -4, yaw: -8, lean: 12, torsoYaw: -8 }),
  fendenteEnd: inGuard('dente', { leg: 'right', x: 0.45 }),
  sottanoHit: pose({ leg: 'right', x: 0.45, hilt: [0.52, 1.2, 0.06], pitch: 12, yaw: -6, roll: 180, lean: 10, torsoYaw: -6 }),
  sottanoEnd: inGuard('finestra', { leg: 'right', x: 0.45 }),
  mezzanoWind: inGuard('donna', { x: 0.05 }),
  mezzanoHit: pose({ leg: 'right', x: 0.42, hilt: [0.48, 1.56, -0.12], pitch: -4, yaw: 30, roll: 90, lean: 10, torsoYaw: -14 }),
  puntaHit: pose({ leg: 'right', x: 0.5, hilt: [0.64, 1.36, 0.04], pitch: 2, yaw: -2, lean: 16, torsoYaw: -2 }),
  dentePunta: pose({ leg: 'right', x: 0.42, hilt: [0.56, 1.4, -0.04], pitch: 10, yaw: -4, lean: 14, torsoYaw: -6 }),

  // Защиты и связка
  /** Остриё противника идёт вперёд */
  oppThrust: pose({ leg: 'right', x: 0.32, hilt: [0.56, 1.36, 0.04], pitch: 0, lean: 14, torsoYaw: -2 }),
  /** Scambiar de punta: шаг вправо, руки низко, остриё высоко — укол поверх его клинка */
  scambio: pose({ leg: 'right', x: 0.42, z: 0.24, hilt: [0.5, 1.2, -0.02], pitch: 14, yaw: -14, lean: 14, torsoYaw: -12 }),
  oppThrustDeflected: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.32, 0.06], pitch: 0, yaw: 22, lean: 12, torsoYaw: 8 }),
  /** Rompere de punta: удар сверху сбивает укол к земле */
  rompere: pose({ leg: 'right', x: 0.3, z: -0.18, hilt: [0.48, 1.12, 0.0], pitch: -34, yaw: 14, lean: 12, torsoYaw: -6 }),
  oppBeatenLow: pose({ leg: 'right', x: 0.32, hilt: [0.46, 1.04, 0.04], pitch: -34, yaw: -12, lean: 14, torsoYaw: 0 }),
  /** Colpo di villano: крестьянин рубит со всей силы */
  villanoWind: inGuard('donna', { x: 0.05 }),
  villanoDown: pose({ leg: 'right', x: 0.42, hilt: [0.48, 0.98, 0.04], pitch: -48, lean: 18, torsoYaw: -6 }),
  /** Шаг влево-вперёд и встреча клинка серединой */
  villanoMeet: pose({ leg: 'left', x: 0.22, z: -0.24, hilt: [0.38, 1.5, -0.02], pitch: 44, yaw: -12, lean: 6, torsoYaw: 10 }),
  villanoMid: pose({ leg: 'right', x: 0.32, hilt: [0.42, 1.48, 0.02], pitch: 50, lean: 10, torsoYaw: -6 }),
  /** Удар после того, как клинок противника сбит или скатился */
  villanoHit: pose({ leg: 'right', x: 0.5, z: -0.16, hilt: [0.56, 1.44, 0.0], pitch: -6, yaw: -4, lean: 14, torsoYaw: -10 }),
  /** Incrosare: встреча клинков серединой */
  incrosa: pose({ leg: 'right', x: 0.28, hilt: [0.5, 1.42, 0.02], pitch: 24, yaw: -6, lean: 8, torsoYaw: -6 }),
  oppIncrosa: pose({ leg: 'right', x: 0.22, hilt: [0.5, 1.44, 0.02], pitch: 24, yaw: -4, lean: 8, torsoYaw: -6 }),
  /** Клинок скользит по рукам, шаг с линии и укол в грудь */
  incrosaArms: pose({ leg: 'right', x: 0.4, z: 0.12, hilt: [0.55, 1.3, 0.0], pitch: -10, yaw: -8, lean: 12, torsoYaw: -8 }),
  incrosaPetto: pose({ leg: 'right', x: 0.62, z: 0.28, hilt: [0.6, 1.26, -0.02], pitch: 6, yaw: -12, lean: 16, torsoYaw: 6 }),
  /** Удар навершием в лицо в тесной игре */
  pomo: pose({ leg: 'left', x: 0.82, z: -0.06, hilt: [0.6, 1.58, -0.02], pitch: 162, yaw: 6, lean: 16, torsoYaw: 10 }),
  oppPomoHit: pose({ leg: 'right', x: 0.0, hilt: [0.42, 1.36, 0.06], pitch: 30, yaw: 12, lean: -2, torsoYaw: 4 })
}
