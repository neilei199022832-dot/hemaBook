import type { Pose } from './types'
import { inGuard, pose } from './poses'

/**
 * Позы приёмов немецкой школы — общие для иллюстраций, эмулятора и конструктора связок (дистанция 2,3 м).
 * Сторона шага, лезвие и цель — по глоссам Рингека и псевдо-Данцига, у стоек Мейера — по его трактату.
 */

/** Два бойца в одном кадре. Углы подобраны расчётом: клинки касаются, удар приходит в цель. Менять только парой */
interface Pair {
  me: Pose
  opp: Pose
}
const pair = (me: Pose, opp: Pose): Pair => ({ me, opp })

export const G = {
  // ── Удары и уколы в стоящего противника ────────────────────────────
  /** Сверху в голову, шаг правой чуть вправо с линии */
  oberhau: pose({ leg: 'right', x: 0.7, z: 0.1, hilt: [0.56, 1.56, -0.05], pitch: 5, yaw: -3, lean: 12, torsoYaw: -8 }),
  /** По диагонали справа — в левую сторону головы */
  diagonal: pose({ leg: 'right', x: 0.76, z: 0.1, hilt: [0.56, 1.56, -0.03], pitch: 4, yaw: -2, roll: 25, lean: 12, torsoYaw: -14 }),
  /** Замах для Mittelhau: клинок горизонтально справа-сзади */
  mittelWind: pose({ hilt: [-0.02, 1.36, 0.34], pitch: 4, yaw: 150, roll: 90, torsoYaw: 38, lean: 2 }),
  /** Горизонтально справа — в левую сторону головы: руки впереди, остриё догоняет */
  mittelhau: pose({ leg: 'right', x: 0.79, z: 0.1, hilt: [0.52, 1.54, -0.13], pitch: 1, yaw: 5.5, roll: 90, lean: 10, torsoYaw: -14 }),
  /** Снизу — по левому предплечью (Мейер, гл. 4) */
  unterhau: pose({ leg: 'right', x: 0.7, z: 0.1, hilt: [0.52, 0.9, 0.06], pitch: 7.5, yaw: -7, lean: 12, torsoYaw: -6 }),
  /** Верхний укол из Ochs, нижний из Pflug и прямой из Langort — всё в лицо */
  stichHigh: pose({ x: 0.42, hilt: [0.6, 1.65, 0.06], pitch: -7, yaw: -5, lean: 12, torsoYaw: 14 }),
  stichLow: pose({ x: 0.42, hilt: [0.6, 1.27, 0.1], pitch: 14, yaw: -8, lean: 12, torsoYaw: 12 }),
  stichLong: pose({ x: 0.42, hilt: [0.64, 1.46, 0.02], pitch: 5, yaw: -3, lean: 14, torsoYaw: 4 }),
  /** Вдогонку в голову, пока меч противника за спиной */
  nachreisen: pose({ leg: 'right', x: 0.66, hilt: [0.56, 1.52, 0], pitch: 7, yaw: -1, lean: 14, torsoYaw: -8 }),
  /** Ansetzen: из Pflug в грудь, из Ochs в лицо */
  ansetzenLow: pose({ x: 0.45, hilt: [0.62, 1.2, 0.05], pitch: 9, yaw: -4, lean: 14, torsoYaw: 10 }),
  ansetzenHigh: pose({ x: 0.45, hilt: [0.62, 1.65, 0.06], pitch: -7, yaw: -4, lean: 14, torsoYaw: 14 }),

  // ── Krumphau ───────────────────────────────────────────────────────
  /** Противник в Ochs на своей левой стороне: меч у левого виска, правая нога впереди */
  ochsLeft: pose({ leg: 'right', hilt: [0.46, 1.64, -0.24], pitch: -10, yaw: 12, torsoYaw: -22 }),
  /** Против Ochs слева: широкий шаг правой вправо, скрещённые руки, длинное лезвие на кисти */
  krump: pose({ leg: 'right', x: 0.49, z: 0.45, hilt: [0.56, 1.72, 0.05], pitch: -2, yaw: -16, roll: 40, lean: 12, torsoYaw: -22 }),
  /** Против Ochs справа — зеркально: шаг левой влево, короткое лезвие */
  krumpLeft: pose({ leg: 'left', x: 0.54, z: -0.44, hilt: [0.56, 1.71, -0.02], pitch: -2.5, yaw: 14, roll: 135, lean: 12, torsoYaw: 22 }),
  /** Удар сверху ушёл мимо: шаг вправо, длинное лезвие на кисти */
  krumpCut: pair(
    pose({ leg: 'right', x: 0.12, z: 0.39, hilt: [0.56, 1.56, -0.03], pitch: -13.5, yaw: -23, roll: 40, lean: 12, torsoYaw: -22 }),
    pose({ leg: 'right', x: 0.3, hilt: [0.52, 1.33, 0], pitch: 9.5, yaw: 4, lean: 10, torsoYaw: -6 })
  ),
  /** Из Schrankhut слева меч взлетает по левой стороне и проворачивается коротким лезвием вперёд… */
  schrankhutRise: pose({ leg: 'right', x: 0.06, hilt: [0.36, 1.5, -0.16], pitch: 70, yaw: -60, roll: 100, lean: 6, torsoYaw: -10 }),
  /** …прыжок левой к его правой стороне, удар по кистям */
  schrankhut: pair(
    pose({ leg: 'left', x: 0.16, z: -0.35, hilt: [0.56, 1.58, 0.05], pitch: -10.5, yaw: 19.5, roll: 135, lean: 12, torsoYaw: 20 }),
    pose({ leg: 'right', x: 0.3, hilt: [0.52, 1.38, 0], pitch: 2, yaw: -4, lean: 10, torsoYaw: -6 })
  ),

  // ── Zwerchhau ──────────────────────────────────────────────────────
  /** Руки над головой, клинок уходит вправо-назад, большой палец снизу */
  zwerchWind: pose({ hilt: [0.06, 1.74, 0.3], pitch: 6, yaw: 150, roll: -90, lean: 2, torsoYaw: 30 }),
  /** Удар сверху пойман сильной частью, короткое лезвие — в левую сторону головы */
  zwerch: pair(
    pose({ leg: 'right', x: 0.42, z: 0.19, hilt: [0.46, 1.71, -0.13], pitch: -7, yaw: -2, roll: -90, lean: 8, torsoYaw: -14 }),
    pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.54, 0.01], pitch: 20.5, yaw: -5.5, lean: 8, torsoYaw: -6 })
  ),

  // ── Schielhau ──────────────────────────────────────────────────────
  /** Короткое лезвие приходит сверху на вытянутый клинок… */
  schielBlade: pair(
    pose({ leg: 'right', x: 0.41, z: 0.1, hilt: [0.5, 1.42, 0.02], pitch: 2, yaw: -10, roll: 180, lean: 10, torsoYaw: -6 }),
    pose({ hilt: [0.6, 1.38, 0], pitch: 8.5, yaw: -4, lean: 12, torsoYaw: 4 })
  ),
  /** …и, не отрываясь от него, остриё входит в шею */
  schiel: pair(
    pose({ leg: 'right', x: 0.63, z: 0.1, hilt: [0.55, 1.49, -0.02], pitch: -1, yaw: -8.5, roll: 180, lean: 12, torsoYaw: -6 }),
    pose({ hilt: [0.6, 1.39, -0.02], pitch: 15.5, yaw: -2, lean: 10, torsoYaw: 4 })
  ),
  /** Против Pflug: поверх его клинка в правое плечо (Рингек) */
  schielPflug: pose({ leg: 'right', x: 0.83, z: 0.1, hilt: [0.55, 1.6, 0], pitch: -13.5, yaw: -19, roll: 180, lean: 12, torsoYaw: -6 }),

  // ── Scheitelhau ────────────────────────────────────────────────────
  /** Сверху в голову на вытянутых высоких руках: меч из Alber не успевает */
  scheitel: pair(
    pose({ leg: 'right', x: 0.67, hilt: [0.6, 1.75, -0.02], pitch: -6, yaw: 0, lean: 14, torsoYaw: -8 }),
    pose({ leg: 'right', hilt: [0.42, 0.97, 0.04], pitch: -29.5, lean: 6 })
  ),
  /** Противник закрылся «короной»: гарда и остриё над головой */
  krone: pair(
    pose({ leg: 'right', x: 0.62, hilt: [0.54, 1.84, 0], pitch: 3.5, yaw: -1, lean: 12, torsoYaw: -8 }),
    pose({ leg: 'right', hilt: [0.38, 1.78, 0], pitch: 16, yaw: 8, roll: 90, lean: 4 })
  ),
  /** Руки остаются высоко, навершие поднимается, остриё опускается через его гарду в грудь */
  kroneStich: pair(
    pose({ leg: 'right', x: 0.83, hilt: [0.56, 1.92, 0], pitch: -33.5, yaw: -0.5, lean: 12, torsoYaw: -8 }),
    pose({ leg: 'right', hilt: [0.38, 1.78, 0], pitch: 16, yaw: 8, roll: 90, lean: 4 })
  ),

  // ── Versetzen и Absetzen ───────────────────────────────────────────
  /** Встречный удар: чужой клинок остаётся слева на сильной части, свой — в голове */
  versetzen: pair(
    pose({ leg: 'right', x: 0.44, z: 0.08, hilt: [0.55, 1.55, -0.06], pitch: 1.5, yaw: -0.5, roll: 20, lean: 12, torsoYaw: -8 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.47, 1.4, -0.02], pitch: 18, yaw: 2.5, lean: 6, torsoYaw: -6 })
  ),
  /** Из Pflug справа меч навивается влево, короткое лезвие на его клинке… */
  absetzenBind: pair(
    pose({ x: 0.02, hilt: [0.5, 1.4, -0.1], pitch: 14, yaw: -1, roll: -80, lean: 8, torsoYaw: 0 }),
    pose({ x: 0.1, hilt: [0.5, 1.43, 0.18], pitch: 9, yaw: -3.5, lean: 10, torsoYaw: 14 })
  ),
  /** …и шаг правой с уколом в лицо */
  absetzen: pair(
    pose({ leg: 'right', x: 0.29, z: 0.06, hilt: [0.55, 1.48, -0.11], pitch: 4, yaw: 2.5, roll: -80, lean: 12, torsoYaw: -8 }),
    pose({ x: 0.3, hilt: [0.52, 1.45, 0.08], pitch: 9, yaw: -3, lean: 10, torsoYaw: 14 })
  ),
  /** То же против нижнего укола из Pflug */
  absetzenLowBind: pair(
    pose({ x: 0.02, hilt: [0.42, 1.27, -0.11], pitch: 14, yaw: 4.5, roll: -80, lean: 8, torsoYaw: 0 }),
    pose({ x: 0.1, hilt: [0.5, 1.26, 0.13], pitch: 9.5, yaw: -2, lean: 10, torsoYaw: 10 })
  ),
  absetzenLow: pair(
    pose({ leg: 'right', x: 0.29, z: 0.06, hilt: [0.55, 1.39, -0.12], pitch: 8, yaw: -0.5, roll: -80, lean: 12, torsoYaw: -8 }),
    pose({ x: 0.3, hilt: [0.52, 1.27, 0.06], pitch: 15.5, yaw: 3, lean: 10, torsoYaw: 10 })
  ),
  /** Alber: удар сверху встречен снизу коротким лезвием */
  alberCatch: pair(
    pose({ leg: 'right', x: 0.09, hilt: [0.4, 1.09, 0.03], pitch: 42, yaw: 3.5, lean: 8, torsoYaw: -8 }),
    pose({ leg: 'right', x: 0.3, hilt: [0.52, 1.47, 0.02], pitch: 9.5, yaw: -6.5, lean: 10, torsoYaw: -8 })
  ),

  // ── Противник просто закрылся ──────────────────────────────────────
  /** Удар сверху остановлен на поднятом клинке. Дальше из этой пары: duplieren, abnehmen, unterhauUnder */
  parry: pair(
    pose({ leg: 'right', x: 0.4, hilt: [0.52, 1.5, 0.06], pitch: 13, yaw: -1.5, lean: 10, torsoYaw: -8 }),
    pose({ x: 0.25, hilt: [0.4, 1.42, 0.02], pitch: 50, yaw: -15.5, lean: 0, torsoYaw: 6 })
  ),
  /** Верх закрыт — снизу по левому предплечью */
  unterhauUnder: pose({ leg: 'right', x: 0.42, z: 0.1, hilt: [0.54, 0.99, 0.06], pitch: 13, yaw: -3.5, lean: 12, torsoYaw: -6 }),
  /** Zwerchhau справа принят на поднятый клинок: левая сторона головы закрыта… */
  zwerchParried: pair(
    pose({ leg: 'right', x: 0.48, z: 0.19, hilt: [0.46, 1.73, -0.04], pitch: -3.5, yaw: 1.5, roll: -90, lean: 8, torsoYaw: -14 }),
    pose({ x: 0.1, hilt: [0.38, 1.48, -0.14], pitch: 74.5, yaw: -13.5, lean: 2, torsoYaw: -8 })
  ),
  /** …и следующий приходит слева, с шагом левой, в правую сторону. Углы «через спину», как у замаха FE.windLeft */
  zwerchLeft: pose({ leg: 'left', x: 0.73, z: -0.22, hilt: [0.46, 1.72, 0.08], pitch: 187.5, yaw: 184, roll: 90, lean: 8, torsoYaw: 14 }),
  /** Krumphau против удара сверху: длинное лезвие падает на плоскость его клинка */
  krumpFlat: pair(
    pose({ leg: 'right', x: 0.3, z: 0.18, hilt: [0.54, 1.48, -0.03], pitch: -2, yaw: -17.5, roll: 40, lean: 10, torsoYaw: -20 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.41, 0.01], pitch: 7, yaw: -1.5, lean: 8, torsoYaw: -6 })
  ),

  // ── Работа в связке ────────────────────────────────────────────────
  /** Остриё, сбитое сильным нажимом (соперник — в BIND.strong) */
  pressed: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.4, -0.02], pitch: 22, yaw: 7.5, lean: 10, torsoYaw: -8 }),
  /** То же, если перед этим боец стоял в защите с левой ногой впереди */
  pressedLeft: pose({ x: 0.3, hilt: [0.5, 1.4, -0.02], pitch: 22, yaw: 7.5, lean: 10, torsoYaw: 4 }),
  /** Оба давят: клинки скрещены серединой, позы одинаковые */
  clinch: pose({ leg: 'right', x: 0.38, hilt: [0.48, 1.38, 0.04], pitch: 44.5, yaw: -5.5, lean: 14, torsoYaw: -6 }),
  /** Соперник отошёл из связки — удар вдогонку с шагом левой */
  pursuit: pose({ leg: 'left', x: 1.01, hilt: [0.56, 1.54, 0], pitch: 4.5, yaw: -1, lean: 12, torsoYaw: 6 }),
  /** Нижнее висящее: навершие к земле, остриё снизу в лицо */
  hangLow: pair(
    pose({ leg: 'right', x: 0.3, hilt: [0.4, 1.1, -0.06], pitch: 34, yaw: 2, roll: -30, lean: 10, torsoYaw: -10 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.36, 0.04], pitch: 12, yaw: 4, lean: 8, torsoYaw: -6 })
  ),
  /** Ответ на навивание: тоже в верхнее висящее (соперник — в BIND.wind) */
  windCounter: pose({ leg: 'right', x: 0.24, hilt: [0.42, 1.74, 0.02], pitch: -7.5, yaw: 7, roll: -90, lean: 8, torsoYaw: -4 }),
  /** Mutieren против мягкой связки: руки вверх, клинок ложится поверх чужого… */
  mutWind: pair(
    pose({ leg: 'right', x: 0.35, hilt: [0.48, 1.72, -0.04], pitch: -31, yaw: -4.5, roll: -90, lean: 10, torsoYaw: -4 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.37, 0.02], pitch: 15.5, yaw: 4, lean: 8, torsoYaw: -6 })
  ),
  /** …и остриё уходит в нижнюю зону */
  mutieren: pair(
    pose({ leg: 'right', x: 0.68, hilt: [0.55, 1.51, -0.07], pitch: -38.5, yaw: 2.5, roll: -90, lean: 16, torsoYaw: -4 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.28, 0.01], pitch: 16, yaw: 11, lean: 8, torsoYaw: -6 })
  ),
  /** Mutieren, когда навили оба (соперник был в windCounter): меч переваливается через его клинок… */
  mutWindHigh: pair(
    pose({ leg: 'right', x: 0.35, hilt: [0.48, 1.79, -0.06], pitch: -21, yaw: -7.5, roll: -90, lean: 10, torsoYaw: -4 }),
    pose({ leg: 'right', x: 0.24, hilt: [0.42, 1.73, 0.02], pitch: -7, yaw: 6, roll: -90, lean: 8, torsoYaw: -4 })
  ),
  /** …и колет вниз, в корпус */
  mutierenHigh: pair(
    pose({ leg: 'right', x: 0.6, hilt: [0.55, 1.69, -0.12], pitch: -31, yaw: 0, roll: -90, lean: 16, torsoYaw: -4 }),
    pose({ leg: 'right', x: 0.24, hilt: [0.44, 1.66, 0.04], pitch: -13.5, yaw: 10, roll: -60, lean: 8, torsoYaw: -4 })
  ),
  /** Duplieren против навитого клинка (windCounter) */
  duplierenHigh: pose({ leg: 'right', x: 0.53, z: 0.08, hilt: [0.52, 1.59, 0.17], pitch: 3, yaw: -13, roll: 70, lean: 12, torsoYaw: -6 }),
  /** Duplieren против сильной связки (BIND.strong): навершие под правую руку, длинное лезвие за его клинок в голову */
  duplieren: pose({ leg: 'right', x: 0.45, z: 0.08, hilt: [0.52, 1.59, 0.16], pitch: 3.5, yaw: -16, roll: 70, lean: 12, torsoYaw: -6 }),
  /** Клинок противника провалился: он давил, а опоры не стало */
  strongFalls: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.2, 0.04], pitch: -12, yaw: -10, lean: 16, torsoYaw: -6 }),
  /** Zucken: меч отдёрнут — и укол с другой стороны */
  zuckBack: pose({ leg: 'right', x: 0.1, hilt: [0.16, 1.32, 0.18], pitch: 32, yaw: 12, lean: 0, torsoYaw: 6 }),
  zucken: pose({ leg: 'right', x: 0.29, hilt: [0.55, 1.52, -0.15], pitch: 4.5, yaw: 4.5, lean: 14, torsoYaw: -6 }),
  /** Abnehmen: клинок снят вверх — и удар в другую сторону головы */
  abnUp: pose({ leg: 'right', x: 0.3, hilt: [0.2, 1.8, 0.08], pitch: 80, lean: 6, torsoYaw: -10 }),
  abnehmen: pose({ leg: 'right', x: 0.29, z: -0.05, hilt: [0.55, 1.53, -0.08], pitch: 4.5, yaw: 3.5, roll: -25, lean: 14, torsoYaw: -10 }),
  /** Durchwechseln: остриё под клинком, его удар проходит мимо… */
  durchDip: pair(
    pose({ x: 0.1, hilt: [0.38, 1.22, 0.14], pitch: -28, yaw: 26, lean: 8, torsoYaw: 8 }),
    pose({ leg: 'right', x: 0.3, hilt: [0.48, 1.3, 0.02], pitch: -8, yaw: -6, lean: 10, torsoYaw: -6 })
  ),
  /** …и укол с другой стороны */
  durchwechseln: pair(
    pose({ x: 0.33, hilt: [0.55, 1.4, -0.16], pitch: 8.5, yaw: 4, lean: 12, torsoYaw: 0 }),
    pose({ leg: 'right', x: 0.3, hilt: [0.48, 1.08, 0.05], pitch: -24, yaw: -10, lean: 12, torsoYaw: -6 })
  ),
  /** Sprechfenster: он снял клинок для удара — прямой укол */
  sprechfenster: pair(
    pose({ leg: 'right', x: 0.38, hilt: [0.64, 1.55, 0], pitch: 2, yaw: -1, lean: 14, torsoYaw: -4 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.28, 1.68, 0.12], pitch: 75, yaw: 8, lean: 4, torsoYaw: -6 })
  ),

  // ── Срезы ──────────────────────────────────────────────────────────
  /** Противник снял меч со связки и заносит его для удара с другой стороны — руки следуют за ним вверх */
  leaves: pair(
    pose({ leg: 'right', x: 0.36, hilt: [0.48, 1.6, 0.02], pitch: 16, yaw: 1, lean: 10, torsoYaw: -8 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.3, 1.6, 0.02], pitch: 72, yaw: 6, lean: 6, torsoYaw: -2 })
  ),
  /** Верхний: он ушёл из связки бить с другой стороны — длинное лезвие сверху на обе руки… */
  sliceTop: pair(
    pose({ leg: 'right', x: 0.46, hilt: [0.52, 1.62, 0.02], pitch: -17.5, yaw: 3, lean: 12, torsoYaw: -8 }),
    pose({ leg: 'right', x: 0.2, hilt: [0.36, 1.48, -0.04], pitch: 68, yaw: 20, lean: 6, torsoYaw: 6 })
  ),
  /** …и руки прижаты */
  slicePress: pair(
    pose({ leg: 'right', x: 0.5, hilt: [0.58, 1.31, 0.04], pitch: -12, yaw: 0.5, lean: 14, torsoYaw: -8 }),
    pose({ leg: 'right', x: 0.15, hilt: [0.36, 1.14, 0], pitch: 29.5, yaw: 26, lean: -2, torsoYaw: 6 })
  ),
  /** Нижний: он врывается с поднятыми руками — лезвие под гардой на предплечьях… */
  sliceUnder: pair(
    pose({ x: 0.1, hilt: [0.48, 1.48, 0.09], pitch: 14.5, yaw: -12.5, lean: 8, torsoYaw: 8 }),
    pose({ leg: 'right', x: 0.68, hilt: [0.25, 1.81, 0.06], pitch: 88, lean: 4, torsoYaw: -6 })
  ),
  /** …и нажим вверх */
  sliceLift: pair(
    pose({ x: 0.25, hilt: [0.5, 1.56, 0.13], pitch: 19.5, yaw: -15, lean: 10, torsoYaw: 8 }),
    pose({ leg: 'right', x: 0.66, hilt: [0.16, 1.91, 0.08], pitch: 109, lean: -4, torsoYaw: -6 })
  ),
  /** Hende drücken: из нижнего среза… */
  handsUnder: pair(
    pose({ leg: 'right', x: 0.46, hilt: [0.46, 1.65, 0.26], pitch: 5, yaw: -22.5, roll: -40, lean: 8, torsoYaw: -8 }),
    pose({ leg: 'right', x: 0.35, hilt: [0.22, 1.85, 0.06], pitch: 92.5, lean: 4, torsoYaw: -6 })
  ),
  /** …шаг левой к его правой стороне, меч поворачивается в верхний срез поверх рук; его толкает на шаг назад */
  handsOver: pair(
    pose({ x: 0.58, z: -0.28, hilt: [0.54, 1.35, -0.01], pitch: -13, yaw: 18.5, lean: 14, torsoYaw: 14 }),
    pose({ x: 0.2, hilt: [0.35, 1.19, 0.02], pitch: 32, yaw: -9.5, lean: -6, torsoYaw: -6 })
  ),

  // ── Борьба ─────────────────────────────────────────────────────────
  /**
   * Durchlaufen: меч над головой, клинок свисает за спину, голова под его правой рукой.
   * У Рингека меч держит одна левая рука, правая обхватывает противника; движок держит меч обеими.
   */
  runUnder: pair(
    pose({ x: 0.78, z: -0.24, height: 0.73, hilt: [0.18, 1.67, 0.01], pitch: 217, lean: 23, torsoYaw: 3 }),
    pose({ leg: 'right', x: 0.3, hilt: [0.38, 1.85, 0.02], pitch: 60, lean: 6, torsoYaw: -6 })
  ),
  /** Правая нога встала за его правую */
  runBehind: pair(
    pose({ leg: 'right', x: 1.52, z: -0.42, height: 0.74, hilt: [0.16, 1.66, 0.02], pitch: 224, lean: 20, torsoYaw: -20 }),
    pose({ leg: 'right', x: 0.2, height: 0.82, hilt: [0.16, 1.86, 0.04], pitch: 84, lean: -14, torsoYaw: -6 })
  ),
  /** Бросок назад через правое бедро */
  runThrow: pair(
    pose({ leg: 'right', x: 1.52, z: -0.42, height: 0.76, hilt: [0.16, 1.6, 0], pitch: 222, lean: 24, torsoYaw: -40 }),
    pose({ leg: 'right', x: 0.12, height: 0.76, hilt: [0.06, 1.76, 0.02], pitch: 104, lean: -34, torsoYaw: -6, wide: 0.8 })
  ),

  // ── Мельница (millPhases) ──────────────────────────────────────────
  /** Укол и удар поверх рук вращающего, пока его клинок уходит назад: он уже близко, шаг не нужен */
  stichMill: pose({ x: 0.03, hilt: [0.6, 1.65, 0.03], pitch: -4, yaw: -0.5, lean: 12, torsoYaw: 10 }),
  cutMill: pose({ x: 0.08, hilt: [0.56, 1.66, 0], pitch: -3, yaw: -1, lean: 12, torsoYaw: 6 }),

  // ── Удары противника ───────────────────────────────────────────────
  /** Обоюдное попадание: укол и удар сверху приходят вместе */
  both: pair(
    pose({ x: 0.15, hilt: [0.6, 1.27, 0.1], pitch: 14, yaw: -8, lean: 12, torsoYaw: 12 }),
    pose({ leg: 'right', x: 0.43, z: 0.09, hilt: [0.56, 1.58, -0.06], pitch: 3.5, yaw: -3, lean: 12, torsoYaw: -8 })
  ),
  /** Середина удара сверху: руки пошли вперёд */
  oberhauMid: pose({ leg: 'right', x: 0.15, hilt: [0.3, 1.66, 0.04], pitch: 62, lean: 6, torsoYaw: -6 }),
  /** Большой замах за спину чуть ближе обычного */
  bigWindup: inGuard('zornhut', { x: 0.1 })
}
