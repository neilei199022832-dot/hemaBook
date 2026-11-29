import type { Scene } from '../types'
import { inGuard, oppIdle, pose } from '../poses'

const D = 2.3

/** Удар снизу по рукам противника */
const underHit = () =>
  pose({ leg: 'right', x: 0.55, hilt: [0.5, 1.05, 0.06], pitch: 6, yaw: -6, lean: 12, torsoYaw: -6 })

/** Удар сверху с подшагом правой ногой (общий финал для нескольких стоек) */
const oberhauHit = () =>
  pose({ leg: 'right', x: 0.42, hilt: [0.56, 1.3, 0.02], pitch: -6, yaw: -3, lean: 12, torsoYaw: -8 })

export const guardScenes: Record<string, Scene> = {
  // Учебная средняя стойка — в ней противник стоит в большинстве иллюстраций
  neutral: {
    distance: D,
    poster: 0,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), hold: 1, caption: 'Средняя стойка: руки перед животом, остриё на горло противника' },
      {
        me: pose({ leg: 'left', x: 0.4, hilt: [0.6, 1.3, 0.04], pitch: 6, lean: 12, torsoYaw: 8 }),
        opp: oppIdle(),
        dur: 0.35,
        hold: 0.8,
        hit: 'me',
        caption: 'Из неё ближе всего до укола — остриё уже на линии'
      },
      { me: inGuard('neutral'), opp: oppIdle(), dur: 0.5, hold: 0.3, caption: 'Возврат в стойку' }
    ]
  },

  'vom-tag': {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('vomTag'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Vom Tag: меч поднят над головой' },
      {
        me: oberhauHit(),
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.8,
        hit: 'me',
        caption: 'Из неё — сильный удар сверху с шагом'
      }
    ]
  },

  ochs: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('ochs'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Ochs: рукоять у виска, остриё в лицо' },
      {
        me: pose({ x: 0.42, hilt: [0.6, 1.55, 0.08], pitch: -7, yaw: -4, lean: 12, torsoYaw: 14 }),
        opp: oppIdle(),
        dur: 0.35,
        hold: 0.8,
        hit: 'me',
        caption: 'Угроза: укол сверху в лицо'
      }
    ]
  },

  pflug: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('pflug'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Pflug: рукоять у бедра, остриё вверх на противника' },
      {
        me: pose({ x: 0.42, hilt: [0.6, 1.22, 0.06], pitch: 12, yaw: -4, lean: 12, torsoYaw: 12 }),
        opp: oppIdle(),
        dur: 0.35,
        hold: 0.8,
        hit: 'me',
        caption: 'Угроза: укол снизу в лицо или грудь'
      }
    ]
  },

  alber: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      {
        me: inGuard('alber'),
        opp: inGuard('vomTag'),
        dur: 0.7,
        hold: 0.8,
        caption: 'Alber: остриё у земли, верх открыт как приманка'
      },
      {
        me: pose({ hilt: [0.38, 1.72, 0.02], pitch: 10, yaw: -72, roll: 90, lean: 4, torsoYaw: 8 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.5, 0.02], pitch: 18, yaw: -2, lean: 10, torsoYaw: -8 }),
        dur: 0.4,
        hold: 0.5,
        bind: true,
        caption: 'Противник бьёт сверху — меч поднимается навстречу'
      },
      {
        me: pose({ leg: 'right', x: 0.35, hilt: [0.56, 1.3, 0.02], pitch: -6, yaw: -3, lean: 12, torsoYaw: -8 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.45, 1.25, -0.25], pitch: -20, yaw: 40, lean: 6, torsoYaw: -8 }),
        dur: 0.4,
        hold: 0.8,
        hit: 'me',
        caption: 'Отбив и ответный удар в голову'
      }
    ]
  },

  langort: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('langort'), opp: oppIdle(), dur: 0.6, hold: 0.9, caption: 'Langort: руки вытянуты, противник на дистанции' },
      {
        me: pose({ x: 0.45, hilt: [0.66, 1.42, 0.02], pitch: -5, lean: 14, torsoYaw: 4 }),
        opp: oppIdle(),
        dur: 0.3,
        hold: 0.8,
        hit: 'me',
        caption: 'Шаг — и остриё уже в лице'
      }
    ]
  },

  zornhut: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('zornhut'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Zornhut: меч заведён за плечо' },
      {
        me: pose({ leg: 'right', x: 0.42, hilt: [0.55, 1.28, -0.04], pitch: -10, yaw: -14, roll: 25, lean: 12, torsoYaw: -14 }),
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.8,
        hit: 'me',
        caption: 'Мощный диагональный удар сверху'
      }
    ]
  },

  schrankhut: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      {
        me: inGuard('schrankhut'),
        opp: inGuard('vomTag'),
        dur: 0.7,
        hold: 0.8,
        caption: 'Schrankhut: клинок по диагонали, остриё у земли'
      },
      {
        me: pose({ hilt: [0.36, 1.58, 0.22], pitch: 52, yaw: -30, roll: 40, lean: 4, torsoYaw: 10 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.45, 0.02], pitch: 15, yaw: -2, lean: 10, torsoYaw: -8 }),
        dur: 0.4,
        hold: 0.5,
        bind: true,
        caption: 'Удар противника встречен снизу'
      },
      {
        me: oberhauHit(),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.45, 1.25, -0.25], pitch: -20, yaw: 40, lean: 6, torsoYaw: -8 }),
        dur: 0.4,
        hold: 0.8,
        hit: 'me',
        caption: 'Ответный удар сверху'
      }
    ]
  },

  nebenhut: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('nebenhut'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Nebenhut: клинок сбоку-сзади, длина скрыта' },
      {
        me: underHit(),
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.8,
        hit: 'me',
        caption: 'Неожиданный удар снизу по рукам'
      }
    ]
  },

  wechsel: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('wechsel'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Wechsel: остриё у земли сзади' },
      {
        me: underHit(),
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.8,
        hit: 'me',
        caption: 'Удар снизу вверх'
      }
    ]
  }
}
