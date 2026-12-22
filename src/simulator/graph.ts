import { BIND, inGuard, millPhases, pose, type GuardName } from '../fencing/poses'
import type { Pose } from '../fencing/types'
import type { FightOption, FightState, Rating, RoleFrame, StateId } from './types'

/**
 * Граф ситуаций поединка по логике Лихтенауэра.
 * Позы заданы в локальных координатах бойца, поэтому одинаково подходят для A и B.
 */

// ── Позы ─────────────────────────────────────────────────────────────
/** Мельница с шагом вперёд на каждый удар */
const MILL = millPhases(0, true)
/** Мельница продолжается на месте, куда боец уже надвинулся */
const MILLC = millPhases(0.6)

export const P = {
  vomTag: inGuard('vomTagShoulder'),
  pflug: inGuard('pflug'),
  wechsel: inGuard('wechsel'),
  zornhut: inGuard('zornhut'),
  back: inGuard('pflug', { x: -0.45 }),

  oberhauMid: pose({ leg: 'right', x: 0.15, hilt: [0.3, 1.66, 0.04], pitch: 62, lean: 6, torsoYaw: -6 }),
  oberhauHit: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.48, 0], pitch: 2, lean: 12, torsoYaw: -8 }),
  oberhauMiss: pose({ leg: 'right', x: 0.35, hilt: [0.5, 1.2, 0], pitch: -30, lean: 12, torsoYaw: -8 }),
  oberhauLanding: pose({ leg: 'right', x: 0.3, hilt: [0.42, 1.42, 0], pitch: 8, lean: 8, torsoYaw: -8 }),

  stichMid: pose({ x: 0.25, hilt: [0.52, 1.3, 0.06], pitch: 8, yaw: -4, lean: 10, torsoYaw: 10 }),
  stichHit: pose({ x: 0.35, hilt: [0.6, 1.24, 0.06], pitch: 10, yaw: -4, lean: 14, torsoYaw: 10 }),
  stichDeflected: pose({ x: 0.3, hilt: [0.5, 1.32, 0.08], pitch: -2, yaw: 16, lean: 10, torsoYaw: 10 }),
  stichPushed: pose({ x: 0.3, hilt: [0.5, 1.28, 0.08], pitch: -4, yaw: 24, lean: 10, torsoYaw: 10 }),
  oberhauDouble: pose({ leg: 'right', x: 0.35, hilt: [0.55, 1.5, 0], pitch: 2, lean: 12, torsoYaw: -8 }),

  unterMid: pose({ leg: 'right', x: 0.3, hilt: [0.35, 0.95, 0.08], pitch: -25, yaw: -6, lean: 10, torsoYaw: -6 }),
  unterLow: pose({ leg: 'right', x: 0.42, hilt: [0.45, 0.92, 0.05], pitch: -26, yaw: -6, lean: 14, torsoYaw: -6 }),
  unterHit: pose({ leg: 'right', x: 0.55, hilt: [0.5, 1.05, 0.06], pitch: 6, yaw: -6, lean: 12, torsoYaw: -6 }),

  // Связка после Zornhau: striker — тот, кто ударил навстречу, bound — чей удар сбит
  bindStriker: BIND.striker,
  bindBound: BIND.bound,
  zornort: BIND.zornort,
  boundDeflected: BIND.deflected,
  boundRetreat: pose({ x: -0.3, hilt: [0.35, 1.3, 0.1], pitch: 35, yaw: 10, lean: 2, torsoYaw: 10 }),

  strongPress: BIND.strong,
  pressedAside: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.4, 0.04], pitch: 20, yaw: 2, lean: 10, torsoYaw: -8 }),
  strongFalls: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.2, 0.04], pitch: -12, yaw: -10, lean: 16, torsoYaw: -6 }),
  clinch: pose({ leg: 'right', x: 0.35, hilt: [0.5, 1.45, 0.04], pitch: 26, yaw: -4, lean: 16, torsoYaw: -6 }),

  zuckBack: pose({ leg: 'right', x: 0.1, hilt: [0.16, 1.32, 0.18], pitch: 32, yaw: 12, lean: 0, torsoYaw: 6 }),
  zuckHit: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.55, -0.12], pitch: 2, yaw: -4, lean: 14, torsoYaw: -6 }),
  abnUp: pose({ leg: 'right', x: 0.3, hilt: [0.2, 1.8, 0.08], pitch: 80, lean: 6, torsoYaw: -10 }),
  abnHit: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.5, -0.14], pitch: 0, yaw: 6, roll: -30, lean: 14, torsoYaw: -10 }),
  duplHit: pose({ leg: 'right', x: 0.48, hilt: [0.58, 1.55, 0.22], pitch: 6, yaw: -16, roll: 180, lean: 14, torsoYaw: -6 }),
  duplHitLong: pose({ leg: 'right', x: 0.62, hilt: [0.62, 1.62, 0.04], pitch: -4, yaw: 24, roll: 180, lean: 14, torsoYaw: -6 }),
  mutWind: pose({ leg: 'right', x: 0.35, hilt: [0.45, 1.75, 0.04], pitch: -28, yaw: -4, roll: 90, lean: 10, torsoYaw: -4 }),
  mutHit: pose({ leg: 'right', x: 0.5, hilt: [0.6, 1.55, 0], pitch: -34, yaw: -2, roll: 90, lean: 16, torsoYaw: -4 }),

  windHigh: pose({ leg: 'right', x: 0.25, hilt: [0.45, 1.62, 0.02], pitch: -15, yaw: -2, roll: 90, lean: 10, torsoYaw: -4 }),
  windHit: pose({ leg: 'right', x: 0.34, hilt: [0.55, 1.6, 0.06], pitch: -9, yaw: -6, roll: 90, lean: 14, torsoYaw: -4 }),
  windCounter: pose({ leg: 'right', x: 0.3, hilt: [0.36, 1.77, 0], pitch: -9, roll: 90, lean: 8, torsoYaw: -4 }),

  zwerchWind: pose({ hilt: [0.06, 1.74, 0.3], pitch: 6, yaw: 150, roll: 90, lean: 2, torsoYaw: 30 }),
  zwerchHit: pose({ leg: 'right', x: 0.4, z: 0.18, hilt: [0.42, 1.78, -0.04], pitch: -6, yaw: -16, roll: 90, lean: 8, torsoYaw: -16 }),
  strikeOnForte: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.62, 0.02], pitch: 12, lean: 8, torsoYaw: -6 }),
  krumpHit: pose({ leg: 'right', x: 0.2, z: 0.22, hilt: [0.58, 1.55, -0.12], pitch: -12, yaw: -22, roll: -30, lean: 12, torsoYaw: -20 }),

  blockHigh: pose({ hilt: [0.3, 1.75, 0.02], pitch: 8, yaw: -75, roll: 90, lean: 2, torsoYaw: 8 }),
  onBlock: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.6, 0.02], pitch: 12, lean: 8, torsoYaw: -8 }),

  absetzenBind: pose({ x: 0.22, hilt: [0.42, 1.42, -0.08], pitch: 5, yaw: 6, roll: 60, lean: 8, torsoYaw: 0 }),
  absetzenHit: pose({ x: 0.42, hilt: [0.56, 1.52, -0.04], pitch: 0, roll: 60, lean: 12, torsoYaw: 0 }),
  /** Глубокий удар снизу: противник подходит сам, поэтому верхний удар достаёт с отставленной ногой */
  unterDeep: pose({ leg: 'right', x: 0.74, hilt: [0.45, 0.92, 0.05], pitch: -26, yaw: -6, lean: 14, torsoYaw: -6 }),
  ueberlaufen: pose({ x: -0.2, hilt: [0.75, 1.5, 0], pitch: 2, lean: 18, wide: 0.6, torsoYaw: 4 }),
  nachreisen: pose({ leg: 'right', x: 0.5, hilt: [0.55, 1.5, 0], pitch: 2, lean: 14, torsoYaw: -8 }),
  ansetzen: pose({ x: 0.48, hilt: [0.62, 1.2, 0.06], pitch: 9, yaw: -4, lean: 14, torsoYaw: 10 }),

  // Удары, ломающие стойки (финал перед попаданием)
  krumpBreak: pose({ leg: 'right', x: 0.49, z: 0.2, hilt: [0.6, 1.66, -0.23], pitch: -12, yaw: -20, roll: -30, lean: 12, torsoYaw: -20 }),
  zwerchBreak: pose({ leg: 'right', x: 0.62, z: 0.18, hilt: [0.42, 1.78, -0.04], pitch: -6, yaw: -16, roll: 90, lean: 8, torsoYaw: -16 }),
  schielBreak: pose({ leg: 'right', x: 0.6, hilt: [0.55, 1.62, 0.04], pitch: -22, yaw: 6, roll: 180, lean: 12, torsoYaw: -6 }),
  scheitelBreak: pose({ leg: 'right', x: 0.45, hilt: [0.62, 1.5, 0], pitch: 5, lean: 14, torsoYaw: -8 }),
  ansetzenLow: pose({ x: 0.5, hilt: [0.62, 1.22, 0.06], pitch: 8, yaw: -4, lean: 14, torsoYaw: 10 }),

  nachreisenShort: pose({ leg: 'right', x: 0.05, hilt: [0.55, 1.5, 0], pitch: 2, lean: 14, torsoYaw: -8 }),
  blockClose: pose({ x: 0.45, hilt: [0.3, 1.75, 0.02], pitch: 8, yaw: -75, roll: 90, lean: 2, torsoYaw: 8 }),
  langortThrust: pose({ x: 0.0, hilt: [0.66, 1.4, 0.02], pitch: -4, lean: 16, torsoYaw: 4 }),
  stepInto: pose({ leg: 'right', x: 0.6, hilt: [0.35, 1.1, 0.08], pitch: 30, yaw: -6, lean: 10, torsoYaw: -6 }),

  throwIn: pose({ leg: 'right', x: 0.8, height: 0.74, hilt: [0.48, 1.74, 0.1], pitch: 70, yaw: 6, lean: 24, torsoYaw: -6 }),
  throwDone: pose({ leg: 'right', x: 1.0, height: 0.76, hilt: [0.36, 1.72, -0.06], pitch: 120, yaw: 10, lean: 20, torsoYaw: -20 }),
  thrown: pose({ leg: 'right', x: 0.15, height: 0.8, hilt: [0.2, 1.75, 0], pitch: 80, lean: -22, torsoYaw: -6, wide: 0.8 })
}

// ── Состояния ────────────────────────────────────────────────────────
export const FIGHT: Record<StateId, FightState> = {
  start: {
    id: 'start',
    actor: 'A',
    title: 'Сближение (Zufechten)',
    text: 'Бойцы на дистанции в своих стойках. Кто первым начнёт действие — получает инициативу (Vor). Что лучше делать, зависит от стойки противника.',
    // Варианты строятся из стоек бойцов — см. startOptions()
    options: []
  },

  windmill: {
    id: 'windmill',
    actor: 'B',
    title: 'Противник крутит мельницу',
    text: 'Меч {A} непрерывно вращается восьмёркой и идёт вперёд: любой шаг навстречу встречает клинок. Но пока клинок описывает дугу, линия посередине на мгновение открыта.',
    options: [
      {
        id: 'stich',
        label: 'Укол в круг',
        technique: 'stich',
        rating: 'best',
        why: 'Остриё по прямой короче любой дуги: укол входит в момент, когда клинок {A} уходит назад, и {B} при этом остаётся на дистанции.',
        next: 'hitB',
        frames: [
          { A: MILLC.backL, B: P.langortThrust, caption: '{B} колет, пока клинок {A} уходит назад', dur: 0.3, hold: 0.7, hit: 'B' }
        ]
      },
      {
        id: 'nachreisen',
        label: 'Удар вдогонку (Nachreisen)',
        technique: 'nachreisen',
        rating: 'good',
        why: 'Поймав ритм, можно ударить сверху, пока клинок {A} на нижней половине круга. Нужен точный тайминг — ошибка на долю секунды встречает следующий удар.',
        next: 'hitB',
        frames: [
          { A: MILLC.backR, B: P.nachreisenShort, caption: '{B} бьёт сверху, когда меч {A} внизу', dur: 0.35, hold: 0.7, hit: 'B' }
        ]
      },
      {
        id: 'retreat',
        label: 'Отступить',
        rating: 'risky',
        why: 'Безопасно: мельница не достаёт. Но {A} продолжает давить и сохраняет инициативу.',
        next: 'start',
        frames: [{ A: MILLC.upR, B: P.back, caption: '{B} отходит от вращающегося клинка', dur: 0.35, hold: 0.3 }]
      },
      {
        id: 'stepIn',
        label: 'Шагнуть навстречу',
        rating: 'bad',
        why: 'Шаг в мельницу встречает очередной удар: именно этого она и ждёт.',
        next: 'hitA',
        frames: [{ A: MILLC.cutL, B: P.stepInto, caption: '{B} шагает вперёд и попадает под удар', dur: 0.3, hold: 0.7, hit: 'A' }]
      },
      {
        id: 'block',
        label: 'Подставить клинок',
        rating: 'bad',
        why: 'Блок закрывает одну сторону, а следующий удар мельницы уже идёт с другой.',
        next: 'hitA',
        frames: [
          { A: MILLC.upL, B: P.blockClose, caption: '{B} ставит блок…', dur: 0.25, hold: 0.05 },
          { A: MILLC.cutL, B: P.blockClose, caption: '…а удар приходит с другой стороны', dur: 0.3, hold: 0.7, hit: 'A' }
        ]
      }
    ]
  },

  broken: {
    id: 'broken',
    actor: 'B',
    title: 'Удар ломает вашу стойку',
    text: 'Мастерский удар {A} закрывает линию, с которой угрожала стойка {B}, и сразу идёт в цель. Ответить из этой стойки уже нечем — разве что ударить, пока он ещё готовил удар.',
    options: [
      {
        id: 'retreat',
        label: 'Отскочить назад',
        rating: 'best',
        why: 'Единственный надёжный ответ — уйти с дистанции: удар проходит в воздух, бой начинается заново.',
        next: 'start',
        frames: [{ B: P.back, caption: '{B} отскакивает — удар проходит мимо', dur: 0.35, hold: 0.4 }]
      },
      {
        id: 'block',
        label: 'Подставить клинок',
        rating: 'risky',
        why: 'Иногда успевает, но инициатива остаётся у {A}, а клинок {B} занят защитой.',
        next: 'blocked',
        frames: [{ B: P.blockHigh, caption: '{B} в последний момент подставляет клинок', dur: 0.3, hold: 0.4, bind: true }]
      },
      {
        id: 'counter',
        label: 'Ударить в ответ из стойки',
        rating: 'bad',
        why: 'Ломающий удар уже закрыл линию и приходит раньше: встречная атака опаздывает.',
        next: 'hitA',
        frames: [{ B: P.oberhauMid, caption: 'Удар {A} попадает раньше', dur: 0.3, hold: 0.6, hit: 'A' }]
      }
    ]
  },

  oberhauIncoming: {
    id: 'oberhauIncoming',
    actor: 'B',
    title: 'Удар сверху летит в голову',
    text: '{A} атакует ударом сверху. Нужно ответить так, чтобы одновременно закрыться и угрожать.',
    options: [
      {
        id: 'zornhau',
        label: 'Zornhau навстречу',
        technique: 'zornhau',
        rating: 'best',
        why: 'Удар гнева сбивает чужой клинок и сразу ставит остриё в лицо атакующему — защита и атака одним движением.',
        next: 'bind',
        frames: [
          { A: P.bindBound, B: P.bindStriker, caption: '{B} бьёт Zornhau навстречу — связка, остриё {B} у лица {A}', dur: 0.35, hold: 0.4, bind: true }
        ]
      },
      {
        id: 'zwerchhau',
        label: 'Zwerchhau',
        technique: 'zwerchhau',
        rating: 'best',
        why: 'Поперечный удар с поднятой рукоятью закрывает голову от удара сверху и сам попадает — «забирает всё, что идёт с крыши».',
        next: 'hitB',
        frames: [
          { A: P.oberhauMid, B: P.zwerchWind, caption: '{B} поднимает руки над головой…', dur: 0.25, hold: 0 },
          { A: P.strikeOnForte, B: P.zwerchHit, caption: '…удар {A} приходит в рукоять, а Zwerchhau — в голову', dur: 0.35, hold: 0.6, hit: 'B' }
        ]
      },
      {
        id: 'krumphau',
        label: 'Krumphau со шагом в сторону',
        technique: 'krumphau',
        rating: 'good',
        why: 'Шаг вправо уводит с линии удара, а кривой удар попадает по рукам. Требует точного тайминга.',
        next: 'hitB',
        frames: [
          { A: P.oberhauLanding, B: P.krumpHit, caption: '{B} уходит вправо и бьёт по рукам {A}', dur: 0.4, hold: 0.6, hit: 'B' }
        ]
      },
      {
        id: 'block',
        label: 'Подставить клинок над головой',
        rating: 'bad',
        why: 'Пассивная защита: удар остановлен, но инициатива остаётся у атакующего, а сам ты ничем не угрожаешь.',
        next: 'blocked',
        frames: [
          { A: P.onBlock, B: P.blockHigh, caption: '{B} подставляет меч — удар {A} остановлен на блоке', dur: 0.35, hold: 0.4, bind: true }
        ]
      },
      {
        id: 'retreat',
        label: 'Отступить назад',
        rating: 'risky',
        why: 'Удар пройдёт мимо, но {A} сохраняет инициативу и может атаковать снова.',
        next: 'start',
        frames: [{ A: P.oberhauMiss, B: P.back, caption: '{B} отходит — удар {A} проходит мимо', dur: 0.4, hold: 0.4 }]
      },
      {
        id: 'nothing',
        label: 'Ничего не делать',
        rating: 'bad',
        why: 'Удар сверху достигает цели.',
        next: 'hitA',
        frames: [{ A: P.oberhauHit, B: P.pflug, caption: 'Удар {A} попадает в голову', dur: 0.35, hold: 0.6, hit: 'A' }]
      }
    ]
  },

  thrustIncoming: {
    id: 'thrustIncoming',
    actor: 'B',
    title: 'Укол в лицо',
    text: '{A} колет из Pflug. Остриё идёт прямо по линии — его нужно убрать с линии и сразу ответить.',
    options: [
      {
        id: 'absetzen',
        label: 'Absetzen — отвести и уколоть',
        technique: 'absetzen',
        rating: 'best',
        why: 'Сильная часть клинка отводит остриё, а своё остриё в то же время идёт в цель — один темп вместо двух.',
        next: 'hitB',
        frames: [
          { A: P.stichDeflected, B: P.absetzenBind, caption: '{B} отводит укол сильной частью клинка…', dur: 0.3, hold: 0.15, bind: true },
          { A: P.stichPushed, B: P.absetzenHit, caption: '…и колет в лицо {A}', dur: 0.3, hold: 0.6, hit: 'B' }
        ]
      },
      {
        id: 'versetzen',
        label: 'Сбить ударом сверху (Versetzen)',
        technique: 'versetzen',
        rating: 'good',
        why: 'Удар по клинку сбивает укол и приводит к связке, где остриё {B} уже на линии.',
        next: 'bind',
        frames: [{ A: P.bindBound, B: P.bindStriker, caption: '{B} сбивает укол — связка', dur: 0.35, hold: 0.4, bind: true }]
      },
      {
        id: 'retreat',
        label: 'Отступить',
        rating: 'risky',
        why: 'Безопасно, но инициатива остаётся у {A}.',
        next: 'start',
        frames: [{ A: P.stichMid, B: P.back, caption: '{B} уходит назад из-под укола', dur: 0.35, hold: 0.3 }]
      },
      {
        id: 'counter',
        label: 'Встречный удар без защиты',
        rating: 'bad',
        why: 'Оба попадают одновременно (обоюдное поражение). В бою с острым оружием это проигрыш обоих.',
        next: 'double',
        frames: [{ A: P.stichHit, B: P.oberhauDouble, caption: 'Укол и удар приходят одновременно', dur: 0.35, hold: 0.7, hit: 'both' }]
      }
    ]
  },

  unterhauIncoming: {
    id: 'unterhauIncoming',
    actor: 'B',
    title: 'Удар снизу по рукам и ногам',
    text: '{A} атакует нижние зоны. Верхний удар длиннее нижнего.',
    options: [
      {
        id: 'ueberlaufen',
        label: 'Überlaufen — убрать ногу и ударить сверху',
        technique: 'ueberlaufen',
        rating: 'best',
        why: 'Удар сверху на полной длине приходит раньше, чем удар снизу дотянется до цели.',
        next: 'hitB',
        frames: [{ A: P.unterDeep, B: P.ueberlaufen, caption: '{B} убирает переднюю ногу и бьёт сверху в голову', dur: 0.4, hold: 0.6, hit: 'B' }]
      },
      {
        id: 'versetzen',
        label: 'Сбить клинок вниз',
        technique: 'versetzen',
        rating: 'good',
        why: 'Удар по клинку закрывает низ и приводит к связке с остриём на линии.',
        next: 'bind',
        frames: [{ A: P.bindBound, B: P.bindStriker, caption: '{B} сбивает удар — связка', dur: 0.4, hold: 0.4, bind: true }]
      },
      {
        id: 'retreat',
        label: 'Отступить',
        rating: 'risky',
        why: 'Удар не достанет, но инициатива у {A}.',
        next: 'start',
        frames: [{ A: P.unterHit, B: P.back, caption: '{B} отходит назад', dur: 0.4, hold: 0.3 }]
      },
      {
        id: 'nothing',
        label: 'Ничего не делать',
        rating: 'bad',
        why: 'Удар снизу попадает по рукам.',
        next: 'hitA',
        frames: [{ A: P.unterHit, B: P.pflug, caption: 'Удар {A} снизу попадает по рукам', dur: 0.4, hold: 0.6, hit: 'A' }]
      }
    ]
  },

  windup: {
    id: 'windup',
    actor: 'B',
    title: 'Противник делает большой замах',
    text: 'Меч {A} заведён за спину — тело открыто, а до удара ещё далеко.',
    options: [
      {
        id: 'nachreisen',
        label: 'Nachreisen — удар вдогонку',
        technique: 'nachreisen',
        rating: 'best',
        why: 'Пока меч противника сзади, он не может защититься: удар в открытую голову.',
        next: 'hitB',
        frames: [{ A: P.zornhut, B: P.nachreisen, caption: '{B} бьёт, пока меч {A} за спиной', dur: 0.35, hold: 0.6, hit: 'B' }]
      },
      {
        id: 'ansetzen',
        label: 'Ansetzen — укол в зону',
        technique: 'ansetzen',
        rating: 'best',
        why: 'Укол — самое быстрое действие, и он попадает раньше, чем закончится замах.',
        next: 'hitB',
        frames: [
          { A: P.zornhut, B: P.pflug, caption: '{B} в Pflug', dur: 0.25, hold: 0 },
          { A: P.zornhut, B: P.ansetzen, caption: '{B} колет в открытую грудь', dur: 0.3, hold: 0.6, hit: 'B' }
        ]
      },
      {
        id: 'wait',
        label: 'Ждать удар',
        rating: 'bad',
        why: 'Время, подаренное противником, упущено — теперь придётся защищаться от сильного удара.',
        next: 'oberhauIncoming',
        frames: [{ A: P.oberhauMid, B: P.pflug, caption: '{A} спокойно наносит удар сверху', dur: 0.4, hold: 0.1 }]
      }
    ]
  },

  bind: {
    id: 'bind',
    actor: 'A',
    title: 'Связка: остриё противника у лица',
    text: 'Клинки соединены, остриё {B} смотрит в лицо {A}. В связке решает чувство (Fühlen): мягко или жёстко держит противник.',
    options: [
      {
        id: 'winden',
        label: 'Winden — навить в Ochs',
        technique: 'winden',
        rating: 'best',
        why: 'Не разрывая контакт, рукоять поднимается, и своё остриё сверху уходит в лицо — чужое остриё смещается с линии.',
        next: 'winding',
        frames: [{ A: P.windHigh, B: P.bindStriker, caption: '{A} навивает: рукоять вверх, остриё к лицу {B}', dur: 0.45, hold: 0.4, bind: true }]
      },
      {
        id: 'press',
        label: 'Сильно давить, сбивая остриё',
        rating: 'good',
        why: 'Давление убирает чужое остриё с линии. Но жёсткость в связке можно использовать против тебя.',
        next: 'bindStrong',
        frames: [{ A: P.strongPress, B: P.pressedAside, caption: '{A} сильно давит и сбивает остриё в сторону', dur: 0.4, hold: 0.4, bind: true }]
      },
      {
        id: 'soft',
        label: 'Ослабить давление',
        rating: 'bad',
        why: 'Мягкую связку противник продавливает: остриё просто идёт вперёд (Zornort).',
        next: 'hitB',
        frames: [{ A: P.boundDeflected, B: P.zornort, caption: '{A} уступает — {B} колет в лицо', dur: 0.35, hold: 0.6, hit: 'B' }]
      },
      {
        id: 'retreat',
        label: 'Выйти из связки назад',
        rating: 'bad',
        why: 'Отход из связки — это открытие: противник следует за мечом (Nachreisen) и попадает.',
        next: 'hitB',
        frames: [{ A: P.boundRetreat, B: P.nachreisen, caption: '{A} отходит — {B} бьёт вдогонку', dur: 0.4, hold: 0.6, hit: 'B' }]
      }
    ]
  },

  bindStrong: {
    id: 'bindStrong',
    actor: 'B',
    title: 'Противник жёстко давит в связке',
    text: '{A} сильно давит на клинок {B}. Сила против силы проигрывает — нужно использовать его давление.',
    options: [
      {
        id: 'zucken',
        label: 'Zucken — рывок и укол с другой стороны',
        technique: 'zucken',
        rating: 'best',
        why: 'Давление противника проваливается в пустоту, а остриё уже идёт в лицо с другой стороны.',
        next: 'hitB',
        frames: [
          { A: P.strongFalls, B: P.zuckBack, caption: '{B} резко убирает меч — давление {A} проваливается…', dur: 0.3, hold: 0.05 },
          { A: P.strongFalls, B: P.zuckHit, caption: '…и колет с другой стороны', dur: 0.3, hold: 0.6, hit: 'B' }
        ]
      },
      {
        id: 'abnehmen',
        label: 'Abnehmen — снять вверх и рубить',
        technique: 'abnehmen',
        rating: 'best',
        why: 'Клинок снимается вверх со связки и рубит в голову с открытой стороны.',
        next: 'hitB',
        frames: [
          { A: P.strongPress, B: P.abnUp, caption: '{B} снимает клинок вверх…', dur: 0.3, hold: 0.05 },
          { A: P.strongFalls, B: P.abnHit, caption: '…и рубит в голову с другой стороны', dur: 0.3, hold: 0.6, hit: 'B' }
        ]
      },
      {
        id: 'duplieren',
        label: 'Duplieren — короткое лезвие за клинок',
        technique: 'duplieren',
        rating: 'good',
        why: 'Не отходя из связки, удар коротким лезвием за чужой клинок в голову.',
        next: 'hitB',
        frames: [{ A: P.strongPress, B: P.duplHit, caption: '{B} бьёт коротким лезвием за клинок {A}', dur: 0.35, hold: 0.6, hit: 'B' }]
      },
      {
        id: 'mutieren',
        label: 'Mutieren — навить и уколоть вниз',
        technique: 'mutieren',
        rating: 'good',
        why: 'Клинок навивается поверх чужого, остриё уходит в нижнюю зону.',
        next: 'hitB',
        frames: [
          { A: P.strongPress, B: P.mutWind, caption: '{B} навивает клинок поверх…', dur: 0.35, hold: 0.05, bind: true },
          { A: P.strongPress, B: P.mutHit, caption: '…и колет в нижнюю зону', dur: 0.3, hold: 0.6, hit: 'B' }
        ]
      },
      {
        id: 'pushBack',
        label: 'Давить в ответ',
        rating: 'bad',
        why: 'Сила против силы: оба застревают в клинче, и выигрывает тот, кто первым сменит действие.',
        next: 'stalemate',
        frames: [{ A: P.clinch, B: P.clinch, caption: 'Оба давят — клинч', dur: 0.4, hold: 0.4, bind: true }]
      }
    ]
  },

  stalemate: {
    id: 'stalemate',
    actor: 'A',
    title: 'Клинч: сила против силы',
    text: 'Оба давят друг на друга вплотную. Кто первым сменит действие — выиграет.',
    options: [
      {
        id: 'zucken',
        label: 'Zucken — рывок и укол',
        technique: 'zucken',
        rating: 'best',
        why: 'Давление противника проваливается, а укол приходит с другой стороны.',
        next: 'hitA',
        frames: [
          { A: P.zuckBack, B: P.strongFalls, caption: '{A} резко убирает меч…', dur: 0.3, hold: 0.05 },
          { A: P.zuckHit, B: P.strongFalls, caption: '…и колет с другой стороны', dur: 0.3, hold: 0.6, hit: 'A' }
        ]
      },
      {
        id: 'durchlaufen',
        label: 'Durchlaufen — проход в борьбу',
        technique: 'durchlaufen',
        rating: 'good',
        why: 'Когда противник высоко давит, можно пройти под его руками и бросить.',
        next: 'hitA',
        frames: [
          { A: P.throwIn, B: P.clinch, caption: '{A} ныряет под руки {B}…', dur: 0.4, hold: 0.1 },
          { A: P.throwDone, B: P.thrown, caption: '…и бросает через бедро', dur: 0.45, hold: 0.7 }
        ]
      },
      {
        id: 'keepPushing',
        label: 'Продолжать давить',
        rating: 'bad',
        why: 'Противник первым меняет действие: рывок — и укол.',
        next: 'hitB',
        frames: [
          { A: P.strongFalls, B: P.zuckBack, caption: '{B} первым рвёт клинок назад…', dur: 0.3, hold: 0.05 },
          { A: P.strongFalls, B: P.zuckHit, caption: '…и колет', dur: 0.3, hold: 0.6, hit: 'B' }
        ]
      }
    ]
  },

  winding: {
    id: 'winding',
    actor: 'B',
    title: 'Противник навивает в связке',
    text: '{A} поднял рукоять, и его остриё сверху смотрит в лицо {B}. Связка всё ещё держится.',
    options: [
      {
        id: 'windBack',
        label: 'Навить в ответ',
        technique: 'winden',
        rating: 'best',
        why: 'Ответное навивание снова закрывает линию и возвращает угрозу.',
        next: 'windingBack',
        frames: [{ A: P.windHigh, B: P.windCounter, caption: '{B} тоже навивает — клинки снова у лица друг друга', dur: 0.45, hold: 0.4, bind: true }]
      },
      {
        id: 'retreat',
        label: 'Отступить из связки',
        rating: 'risky',
        why: 'Можно уйти, если сделать это вовремя, но инициатива достаётся {A}.',
        next: 'start',
        frames: [{ A: P.windHigh, B: P.back, caption: '{B} отходит назад', dur: 0.4, hold: 0.3 }]
      },
      {
        id: 'nothing',
        label: 'Ничего не делать',
        rating: 'bad',
        why: 'Остриё сверху просто идёт вперёд в лицо.',
        next: 'hitA',
        frames: [{ A: P.windHit, B: P.bindStriker, caption: '{A} колет сверху в лицо', dur: 0.3, hold: 0.6, hit: 'A' }]
      }
    ]
  },

  windingBack: {
    id: 'windingBack',
    actor: 'A',
    title: 'Навивание на навивание',
    text: 'Оба бойца навили клинки высоко. Нужно перейти к другой цели.',
    options: [
      {
        id: 'mutieren',
        label: 'Mutieren — в нижнюю зону',
        technique: 'mutieren',
        rating: 'best',
        why: 'Наверху всё закрыто — остриё уходит вниз поверх чужого клинка.',
        next: 'hitA',
        frames: [
          { A: P.mutWind, B: P.windCounter, caption: '{A} переводит клинок…', dur: 0.3, hold: 0.05, bind: true },
          { A: P.mutHit, B: P.windCounter, caption: '…и колет в нижнюю зону', dur: 0.3, hold: 0.6, hit: 'A' }
        ]
      },
      {
        id: 'duplieren',
        label: 'Duplieren — удар за клинок',
        technique: 'duplieren',
        rating: 'good',
        why: 'Короткое лезвие бьёт за клинок противника в голову.',
        next: 'hitA',
        frames: [{ A: P.duplHit, B: P.windCounter, caption: '{A} бьёт коротким лезвием за клинок', dur: 0.35, hold: 0.6, hit: 'A' }]
      },
      {
        id: 'retreat',
        label: 'Выйти из связки',
        rating: 'risky',
        why: 'Обмен прекращается, инициатива переходит к противнику.',
        next: 'start',
        frames: [{ A: P.back, B: P.windCounter, caption: '{A} отходит', dur: 0.4, hold: 0.3 }]
      }
    ]
  },

  blocked: {
    id: 'blocked',
    actor: 'A',
    title: 'Удар остановлен блоком',
    text: '{B} просто подставил клинок. Инициатива всё ещё у {A}, а клинок {B} занят защитой.',
    options: [
      {
        id: 'duplieren',
        label: 'Duplieren — за клинок в голову',
        technique: 'duplieren',
        rating: 'best',
        why: 'Не отрываясь от блока, короткое лезвие бьёт за чужой клинок.',
        next: 'hitA',
        frames: [{ A: P.duplHitLong, B: P.blockHigh, caption: '{A} бьёт коротким лезвием за блок', dur: 0.35, hold: 0.6, hit: 'A' }]
      },
      {
        id: 'abnehmen',
        label: 'Снять клинок и ударить снизу',
        technique: 'abnehmen',
        rating: 'good',
        why: 'Блок защищает только верх — удар в открытый низ.',
        next: 'hitA',
        frames: [
          { A: P.zuckBack, B: P.blockHigh, caption: '{A} снимает клинок с блока…', dur: 0.3, hold: 0.05 },
          { A: P.unterHit, B: P.blockHigh, caption: '…и бьёт снизу по рукам', dur: 0.35, hold: 0.6, hit: 'A' }
        ]
      },
      {
        id: 'press',
        label: 'Давить на блок',
        rating: 'bad',
        why: 'Жёсткое давление даёт противнику возможность сыграть на нём — рывок или снятие клинка.',
        next: 'bindStrong',
        frames: [{ A: P.strongPress, B: P.pressedAside, caption: '{A} давит на клинок {B}', dur: 0.4, hold: 0.4, bind: true }]
      }
    ]
  },

  hitA: { id: 'hitA', title: '{A} попадает', text: 'Поединок окончен.', options: [], end: 'A' },
  hitB: { id: 'hitB', title: '{B} попадает', text: 'Поединок окончен.', options: [], end: 'B' },
  double: { id: 'double', title: 'Обоюдное попадание', text: 'Оба бойца поражены — плохой исход для обоих.', options: [], end: 'both' }
}

export const RATING_LABEL = {
  best: 'Лучший выбор',
  good: 'Хорошо',
  risky: 'Рискованно',
  bad: 'Ошибка'
} as const

export const RATING_SCORE = { best: 3, good: 2, risky: 1, bad: 0 } as const

// ── Стойки в эмуляторе ───────────────────────────────────────────────

export interface SimGuard {
  key: GuardName
  /** id стойки в учебнике */
  term: string
}

export const SIM_GUARDS: SimGuard[] = [
  { key: 'vomTag', term: 'vom-tag' },
  { key: 'ochs', term: 'ochs' },
  { key: 'pflug', term: 'pflug' },
  { key: 'alber', term: 'alber' },
  { key: 'langort', term: 'langort' },
  { key: 'zornhut', term: 'zornhut' },
  { key: 'schrankhut', term: 'schrankhut' },
  { key: 'nebenhut', term: 'nebenhut' },
  { key: 'wechsel', term: 'wechsel' }
]

const HIGH: GuardName[] = ['vomTag', 'zornhut']
const THRUST: GuardName[] = ['ochs', 'pflug', 'langort']
const LOW: GuardName[] = ['alber', 'schrankhut', 'nebenhut', 'wechsel']

const guardName = (g: GuardName) => {
  const names: Partial<Record<GuardName, string>> = {
    vomTag: 'Vom Tag',
    vomTagShoulder: 'Vom Tag',
    ochs: 'Ochs',
    pflug: 'Pflug',
    alber: 'Alber',
    langort: 'Langort',
    zornhut: 'Zornhut',
    schrankhut: 'Schrankhut',
    nebenhut: 'Nebenhut',
    wechsel: 'Wechsel'
  }
  return names[g] ?? g
}

/** Мастерский удар, ломающий стойку защитника */
const BREAKERS: Partial<Record<GuardName, { technique: string; label: string; final: typeof P.krumpBreak; why: string }>> = {
  vomTag: {
    technique: 'zwerchhau',
    label: 'Zwerchhau',
    final: P.zwerchBreak,
    why: '«Zwerch nimmt, was vom Tag kommt»: поднятая рукоять закрывает от удара сверху, а клинок бьёт в голову.'
  },
  ochs: {
    technique: 'krumphau',
    label: 'Krumphau',
    final: P.krumpBreak,
    why: 'Кривой удар со шагом в сторону уходит с линии укола из Ochs и бьёт по рукам.'
  },
  pflug: {
    technique: 'schielhau',
    label: 'Schielhau',
    final: P.schielBreak,
    why: 'Косой удар коротким лезвием сбивает выставленное остриё Pflug и приходит в плечо.'
  },
  langort: {
    technique: 'schielhau',
    label: 'Schielhau',
    final: P.schielBreak,
    why: 'Schielhau ломает Langort: удар поверх вытянутого клинка уводит остриё и попадает.'
  },
  alber: {
    technique: 'scheitelhau',
    label: 'Scheitelhau',
    final: P.scheitelBreak,
    why: 'Темечный удар на полной длине: из Alber противник не успевает поднять меч к голове.'
  }
}

/** Переход в нужную стойку перед атакой, если атакующий стоит в другой */
const prep = (from: GuardName, ok: GuardName[], to: GuardName, caption: string): RoleFrame[] =>
  ok.includes(from) ? [] : [{ A: inGuard(to), caption, dur: 0.4, hold: 0.05 }]

const DOWN: Record<Rating, Rating> = { best: 'good', good: 'risky', risky: 'bad', bad: 'bad' }
const UNPREPARED =
  ' Но удар идёт не из своей стойки: сначала меч переходит в нужную, противник видит подготовку и может ударить на неё.'

/**
 * Удар из неподготовленной стойки: та же техника, но с лишним движением — оценка на две ступени ниже,
 * а противнику открывается удар на подготовку
 */
function withPrep(o: FightOption, att: GuardName, ok: GuardName[], to: GuardName): FightOption {
  if (ok.includes(att)) return o
  // На две ступени: против подготовки у противника есть верный ответ — удар на неё
  const rating = DOWN[DOWN[o.rating]]
  return { ...o, rating, why: o.why + UNPREPARED, prep: inGuard(to), prepUp: to === 'vomTag' || to === 'vomTagShoulder' }
}

/** Удары сверху: меч уже поднят — из Vom Tag, Zornhut или Ochs (рукоять у головы) */
const ABOVE: GuardName[] = ['vomTag', 'zornhut', 'ochs']

/**
 * Варианты атаки для бойца A в стойке att против стойки защитника def.
 * Оценки — по логике Лихтенауэра: «ломающий» удар против конкретной стойки лучше всего,
 * удар сверху в остриё на линии рискован, удар снизу против высоких стоек наказывается Überlaufen.
 */
export function startOptions(att: GuardName, def: GuardName): FightOption[] {
  const out: FightOption[] = []
  const breaker = BREAKERS[def]
  const defName = guardName(def)

  if (breaker) {
    out.push(withPrep({
      id: 'break',
      label: `${breaker.label} — ломает ${defName}`,
      technique: breaker.technique,
      rating: 'best',
      why: breaker.why,
      next: 'broken',
      frames: [
        ...prep(att, ABOVE, 'vomTagShoulder', '{A} поднимает меч'),
        { A: breaker.final, caption: `{A} бьёт ${breaker.label}`, dur: 0.4, hold: 0.15 }
      ]
    }, att, ABOVE, 'vomTagShoulder'))
  }

  const ob: Rating = THRUST.includes(def) || def === 'alber' ? 'risky' : 'good'
  out.push(withPrep({
    id: 'oberhau',
    label: ABOVE.includes(att) ? 'Удар сверху' : 'Удар сверху (через Vom Tag)',
    technique: 'oberhau',
    rating: ob,
    why:
      ob === 'risky'
        ? def === 'alber'
          ? 'Alber — приманка: противник ждёт именно удара сверху, чтобы встретить его снизу.'
          : `Остриё ${defName} уже на линии: удар сверху легко встречают отведением с уколом (Absetzen).`
        : 'Сильный удар с инициативой: противник вынужден отвечать, а не атаковать.',
    next: 'oberhauIncoming',
    frames: [
      ...prep(att, ABOVE, 'vomTag', '{A} поднимает меч в Vom Tag'),
      { A: P.oberhauMid, caption: '{A} шагает и бьёт сверху', dur: 0.35, hold: 0.1 }
    ]
  }, att, ABOVE, 'vomTag'))

  // Против Zornhut укол хорош, только если остриё уже на линии: переход в Pflug даёт ему время
  const thrustBest = def === 'zornhut' && THRUST.includes(att)
  out.push(withPrep({
    id: 'stich',
    label: thrustBest ? 'Ansetzen — укол в открытое тело' : THRUST.includes(att) ? 'Укол' : 'Укол (через Pflug)',
    technique: thrustBest ? 'ansetzen' : 'stich',
    rating: thrustBest ? 'best' : 'good',
    why: thrustBest
      ? 'Противник в Zornhut держит меч за спиной: укол — самое быстрое действие и приходит раньше его удара.'
      : 'Укол — кратчайший путь к цели; противнику нужно сразу убрать остриё с линии.',
    next: thrustBest ? 'hitA' : 'thrustIncoming',
    frames: thrustBest
      ? [
          ...prep(att, THRUST, 'pflug', '{A} переходит в Pflug'),
          { A: P.ansetzenLow, caption: '{A} колет, пока меч {B} за спиной', dur: 0.3, hold: 0.6, hit: 'A' }
        ]
      : [
          ...prep(att, THRUST, 'pflug', '{A} переходит в Pflug'),
          { A: P.stichMid, caption: '{A} колет с шагом', dur: 0.3, hold: 0.1 }
        ]
  }, att, THRUST, 'pflug'))

  const unterBad = def === 'alber' || HIGH.includes(def)
  out.push(withPrep({
    id: 'unterhau',
    label: LOW.includes(att) ? 'Удар снизу' : 'Удар снизу (через Wechsel)',
    technique: 'unterhau',
    rating: unterBad ? 'bad' : 'risky',
    why: unterBad
      ? `Из ${defName} верхний удар длиннее нижнего — противник ответит Überlaufen.`
      : 'Удар снизу медленнее и короче верхнего: против него есть простой ответ — Überlaufen.',
    next: 'unterhauIncoming',
    frames: [
      ...prep(att, LOW, 'wechsel', '{A} опускает меч в Wechsel'),
      { A: P.unterMid, caption: '{A} бьёт снизу', dur: 0.35, hold: 0.1 }
    ]
  }, att, LOW, 'wechsel'))

  out.push(withPrep({
    id: 'muehle',
    label: HIGH.includes(att) ? 'Крутить мельницу' : 'Крутить мельницу (через Vom Tag)',
    technique: 'muehle',
    rating: 'risky',
    why: 'Мельница держит противника на дистанции и давит на него, но пока клинок описывает дугу, середина открыта для укола.',
    next: 'windmill',
    frames: [
      ...prep(att, HIGH, 'vomTagShoulder', '{A} поднимает меч'),
      { A: MILL.cutR, caption: '{A} начинает мельницу: удар справа…', dur: 0.3, hold: 0 },
      { A: MILL.backL, caption: '…клинок уходит назад…', dur: 0.3, hold: 0 },
      { A: MILL.upL, caption: '…над левым плечом…', dur: 0.3, hold: 0 },
      { A: MILL.cutL, caption: '…удар слева с шагом…', dur: 0.3, hold: 0 },
      { A: MILL.backR, caption: '…и вращение продолжается', dur: 0.3, hold: 0 },
      { A: MILL.upR, caption: '{A} надвигается мельницей', dur: 0.3, hold: 0.1 }
    ]
  }, att, HIGH, 'vomTagShoulder'))

  if (att !== 'zornhut') {
    out.push({
      id: 'windup',
      label: 'Большой замах за спину',
      technique: 'zornhut',
      rating: 'bad',
      why: 'Замах долгий и открывает всё тело: противник ударит или уколет, пока меч сзади.',
      next: 'windup',
      frames: [{ A: P.zornhut, caption: '{A} широко заводит меч за спину', dur: 0.7, hold: 0.2 }]
    })
  }

  return out
}

/** Смена стойки как ход: инициатива переходит к противнику. x — где боец стоит (шаги вперёд и назад) */
export function guardChangeOption(to: GuardName, term: string, x = 0): FightOption {
  const bad = to === 'zornhut'
  return {
    id: `guard-${to}`,
    label: `Перейти в ${guardName(to)}`,
    technique: term,
    rating: bad ? 'bad' : 'risky',
    why: bad
      ? 'Zornhut — это замах: тело открыто, и противник получает время для укола.'
      : 'Смена стойки — не атака: ход переходит к противнику. Полезно, чтобы закрыться от его лучшего удара или спровоцировать.',
    next: 'start',
    swapRoles: true,
    frames: [{ A: inGuard(to, { x }), caption: `{A} переходит в ${guardName(to)}`, dur: 0.6, hold: 0.3 }]
  }
}

// ── Передвижение ─────────────────────────────────────────────────────

/** Длина шага назад, разрывающего дистанцию, м */
export const STEP_BACK = 0.5

/** Шаг назад на дистанции удара: из меры, ход к противнику */
export function stepBackOption(guard: GuardName, x: number): FightOption {
  return {
    id: 'stepBack',
    label: 'Шаг назад — выйти из дистанции',
    rating: 'risky',
    why: 'Без шага вас отсюда не достанут, но и вы не угрожаете: противник получает время сменить стойку или подойти.',
    next: 'start',
    swapRoles: true,
    frames: [{ A: inGuard(guard, { x: x - STEP_BACK }), caption: '{A} отходит на шаг — вне дистанции удара', dur: 0.7, hold: 0.3 }]
  }
}

/** Вне дистанции: подойти до меры. x — куда встанет боец */
export function approachOption(guard: GuardName, x: number): FightOption {
  return {
    id: 'approach',
    label: 'Сблизиться',
    rating: 'good',
    why: 'Чтобы ударить, нужно войти в дистанцию. Входите в стойке, из которой встретите его удар: на подходе ход переходит к противнику, и он может напасть первым.',
    next: 'start',
    swapRoles: true,
    frames: [{ A: inGuard(guard, { x }), caption: '{A} подходит на дистанцию удара', dur: 0.7, hold: 0.3 }]
  }
}

/** Вне дистанции: стоять и ждать */
export function waitOption(guard: GuardName, x: number): FightOption {
  return {
    id: 'wait',
    label: 'Ждать вне дистанции',
    rating: 'risky',
    why: 'Пока вы ждёте, ничего не происходит, но инициатива отдана: противник выбирает, когда и из какой стойки подойти.',
    next: 'start',
    swapRoles: true,
    frames: [{ A: inGuard(guard, { x }), caption: '{A} ждёт в стойке', dur: 0.5, hold: 0.3 }]
  }
}

/** Удар на подготовку: противник перестраивался в другую стойку для удара — бить, пока он не готов */
export function intoPrepOption(prepPose: Pose, up: boolean): FightOption {
  return {
    id: 'intoPrep',
    // Nachreisen у Рингека — удар, пока противник поднимает меч к удару; на опускание меча — просто удар на подготовку
    label: up ? 'Nachreisen — ударить на замах' : 'Ударить на подготовку',
    technique: up ? 'nachreisen' : undefined,
    rating: 'best',
    why: up
      ? 'Пока {A} поднимал меч к удару, клинок не угрожал: удар вдогонку в этот момент приходит раньше его удара.'
      : 'Пока {A} переводил меч в другую стойку, клинок не угрожал: удар в этот момент приходит раньше его атаки.',
    next: 'hitB',
    // A ещё в позе подготовки (ход подготовки остановился на ней) — удар B приходит раньше его удара
    frames: [{ A: prepPose, B: P.nachreisen, caption: up ? '{B} бьёт вдогонку, пока {A} ещё поднимает меч' : '{B} бьёт, пока {A} ещё переводит меч', dur: 0.55, hold: 0.6, hit: 'B' }]
  }
}

export { guardName }
