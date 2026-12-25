import { inGuard, pose } from './poses'
import { G } from './germanPoses'

/**
 * Позы приёмов Фиоре — общие для иллюстраций и конструктора связок (дистанция 2,3 м).
 * Углы подобраны расчётом: клинки касаются, удар приходит в цель. Пары «боец — opp» менять только вместе.
 */
export const F = {
  // ── Удары ──
  /** Фенденте справа — та же диагональ, что у Zornhau: в левую сторону головы */
  fendenteHit: G.diagonal,
  fendenteEnd: inGuard('dente', { x: 0.7, z: 0.1 }),
  /** Роверсо сверху из левой Donna: шаг левой, длинное лезвие в правую сторону головы */
  roversoHit: pose({ leg: 'left', x: 0.75, z: -0.08, hilt: [0.56, 1.59, 0.04], pitch: 4, yaw: -2.5, roll: -25, lean: 12, torsoYaw: 12 }),
  roversoEnd: inGuard('tuttaPorta', { x: 0.7, z: -0.08 }),
  /** Соттано справа: длинное лезвие снизу по рукам, дальше меч остаётся в Posta Longa */
  sottanoHit: pose({ leg: 'right', x: 0.7, z: 0.1, hilt: [0.52, 0.9, 0.06], pitch: 7.5, yaw: -7, roll: 180, lean: 12, torsoYaw: -6 }),
  sottanoEnd: pose({ leg: 'right', x: 0.62, z: 0.1, hilt: [0.52, 1.4, 0], pitch: 2, yaw: 0, roll: 180, lean: 10, torsoYaw: -4 }),
  /** Руки противника подбиты ударом снизу */
  armsKnocked: pose({ x: -0.05, hilt: [0.34, 1.16, 0.26], pitch: 40, yaw: 20, lean: 2, torsoYaw: 26 }),
  /** Медзано: клинок ложится горизонтально за плечом… Углы отсчитаны через спину, чтобы удар шёл поперёк, а не сверху */
  mezzanoWind: pose({ hilt: [0.12, 1.3, 0.38], pitch: 176, yaw: -30, roll: -90, lean: 2, torsoYaw: 34 }),
  /** …и бьёт поперёк: справа длинным лезвием в левое плечо, слева коротким в правое */
  mezzanoHit: pose({ leg: 'right', x: 0.67, z: 0.1, hilt: [0.52, 1.3, 0.01], pitch: 181, yaw: -177.5, roll: -90, lean: 10, torsoYaw: -14 }),
  mezzanoLeftWind: pose({ leg: 'right', hilt: [0.1, 1.36, -0.38], pitch: 170, yaw: 40, roll: -90, lean: 2, torsoYaw: -34 }),
  mezzanoLeftHit: pose({ leg: 'left', x: 0.84, z: -0.4, hilt: [0.52, 1.38, 0.02], pitch: 181, yaw: 194, roll: -90, lean: 10, torsoYaw: 14 }),
  puntaHit: pose({ leg: 'right', x: 0.58, z: 0.05, hilt: [0.64, 1.44, 0.04], pitch: 6, yaw: -5, lean: 16, torsoYaw: -2 }),
  /** Укол снизу в лицо: впереди остаётся правая нога */
  dentePunta: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.29, -0.04], pitch: 14, yaw: 0.5, lean: 14, torsoYaw: -6 }),

  // ── Защиты и связка ──
  /** Остриё противника идёт вперёд */
  oppThrust: pose({ leg: 'right', x: -0.05, hilt: [0.56, 1.36, 0.04], pitch: 0, lean: 14, torsoYaw: -2 }),
  /** Scambiar de punta: уход с линии (здесь вправо), руки низко, остриё высоко — укол поверх его клинка */
  scambio: pose({ leg: 'right', x: 0.36, z: 0.24, hilt: [0.54, 1.24, -0.18], pitch: 23, yaw: -8.5, lean: 14, torsoYaw: -12 }),
  oppThrustDeflected: pose({ leg: 'right', x: 0.3, hilt: [0.52, 1.27, -0.04], pitch: 9.5, yaw: 5, lean: 12, torsoYaw: 0 }),
  /** Rompere de punta: пока он колет, руки идут высоко… */
  rompereRise: pose({ hilt: [0.26, 1.7, 0.1], pitch: 82, yaw: 2, lean: 4, torsoYaw: 14 }),
  /** …и удар сверху сбивает укол к земле */
  rompere: pose({ leg: 'right', x: 0.25, z: -0.16, hilt: [0.48, 1.13, 0], pitch: -30.5, yaw: 19.5, lean: 12, torsoYaw: -6 }),
  oppBeatenLow: pose({ leg: 'right', x: 0.32, hilt: [0.48, 1, 0.06], pitch: -32.5, yaw: -10, lean: 14, torsoYaw: 0 }),
  /** Сразу обратно коротким лезвием — снизу под бороду */
  rompereHit: pose({ leg: 'right', x: 0.32, z: -0.16, hilt: [0.56, 1.22, 0.11], pitch: 15, yaw: -1, lean: 14, torsoYaw: -8 }),
  /** Colpo di villano: ждём на узком шаге, левая нога впереди; крестьянин рубит со всей силы */
  villanoWait: inGuard('tuttaPorta', { wide: 0.75 }),
  villanoWind: inGuard('donnaRise', { x: 0.05 }),
  /** Левая уходит с линии, правая проходит наискось: клинок встречен серединой */
  villanoMeet: pose({ leg: 'right', x: 0.18, z: -0.24, hilt: [0.42, 1.45, 0.05], pitch: 41.5, yaw: 21, lean: 6, torsoYaw: -4 }),
  villanoMid: pose({ leg: 'right', x: 0.32, hilt: [0.48, 1.54, 0.01], pitch: 32.5, yaw: 5.5, lean: 10, torsoYaw: -6 }),
  villanoDown: pose({ leg: 'right', x: 0.32, hilt: [0.48, 0.98, 0.06], pitch: -48, yaw: -6, lean: 12, torsoYaw: -6 }),
  /** Удар после того, как клинок противника скатился к земле */
  villanoHit: pose({ leg: 'right', x: 0.28, z: -0.2, hilt: [0.56, 1.49, 0.12], pitch: 0.5, yaw: 0, lean: 14, torsoYaw: -10 }),
  /** Incrosare: встреча клинков серединой. Впереди левая: правая проходит уже с уколом (Гетти, л. 25v) */
  incrosa: pose({ leg: 'left', x: 0.28, hilt: [0.5, 1.42, 0.02], pitch: 24, yaw: -6, lean: 8, torsoYaw: -6 }),
  oppIncrosa: pose({ leg: 'right', x: 0.22, hilt: [0.5, 1.44, 0.02], pitch: 24, yaw: -4, lean: 8, torsoYaw: -6 }),
  /** Клинок скользит по рукам, шаг с линии и укол в грудь */
  incrosaArms: pose({ leg: 'right', x: 0.38, z: 0.12, hilt: [0.55, 1.35, 0.02], pitch: -2.5, yaw: -7, lean: 12, torsoYaw: -8 }),
  incrosaPetto: pose({ leg: 'right', x: 0.44, z: 0.24, hilt: [0.6, 1.29, 0.04], pitch: 1.5, yaw: -12, lean: 14, torsoYaw: -4 }),
  /** Тесная игра: противник давит, клинки скрещены у гард */
  stretto: pose({ leg: 'right', x: 0.5, z: -0.04, hilt: [0.36, 1.37, 0.07], pitch: 56, yaw: -8.5, lean: 8, torsoYaw: -6 }),
  oppStretto: pose({ leg: 'right', x: 0.67, hilt: [0.36, 1.35, 0.05], pitch: 61.5, yaw: -7, lean: 10, torsoYaw: -6 }),
  /** Удар навершием в лицо обеими руками — второй вариант Фиоре (Гетти, л. 28r) */
  pomo: pose({ leg: 'left', x: 0.92, z: -0.16, hilt: [0.54, 1.64, 0.16], pitch: 145, yaw: 0, lean: 14, torsoYaw: 20 }),
  oppPomoHit: pose({ leg: 'right', x: 0.67, hilt: [0.34, 1.12, 0.2], pitch: 44, yaw: 26, lean: -8, torsoYaw: 8 })
}
