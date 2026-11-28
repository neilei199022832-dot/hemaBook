import type { Scene } from '../types'
import { inGuard, oppIdle, pose } from '../poses'

const D = 2.3

export const strikeScenes: Record<string, Scene> = {
  // ── Базовые удары ──────────────────────────────────────────────────
  oberhau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('vomTag'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Замах: меч в Vom Tag' },
      {
        me: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.48, 0], pitch: 2, lean: 12, torsoYaw: -8 }),
        opp: oppIdle(),
        dur: 0.4,
        hold: 0.9,
        hit: 'me',
        caption: 'Удар сверху вниз с шагом правой ногой'
      }
    ]
  },

  mittelhau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      {
        me: pose({ hilt: [-0.02, 1.36, 0.34], pitch: 4, yaw: 150, roll: 90, torsoYaw: 38, lean: 2 }),
        opp: oppIdle(),
        dur: 0.6,
        hold: 0.4,
        caption: 'Замах вправо, клинок горизонтально'
      },
      {
        me: pose({ leg: 'right', x: 0.45, hilt: [0.48, 1.36, -0.05], pitch: 2, yaw: -24, roll: 90, lean: 10, torsoYaw: -16 }),
        opp: oppIdle(),
        dur: 0.4,
        hold: 0.9,
        hit: 'me',
        caption: 'Горизонтальный удар на уровне головы'
      }
    ]
  },

  unterhau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('wechsel'), opp: oppIdle(), dur: 0.6, hold: 0.4, caption: 'Меч опущен назад-вниз' },
      {
        me: pose({ leg: 'right', x: 0.55, hilt: [0.5, 1.05, 0.06], pitch: 6, yaw: -6, lean: 12, torsoYaw: -6 }),
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.9,
        hit: 'me',
        caption: 'Удар снизу вверх по рукам'
      }
    ]
  },

  // ── Мастерские удары ───────────────────────────────────────────────
  zornhau: {
    distance: D,
    poster: 2,
    frames: [
      {
        me: inGuard('vomTagShoulder'),
        opp: inGuard('vomTag'),
        hold: 0.6,
        caption: 'Оба в верхних стойках'
      },
      {
        me: inGuard('vomTagShoulder'),
        opp: pose({ leg: 'right', x: 0.15, hilt: [0.3, 1.66, 0.04], pitch: 62, lean: 6, torsoYaw: -6 }),
        dur: 0.35,
        hold: 0.05,
        caption: 'Противник бьёт сверху…'
      },
      {
        me: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.4, 0.02], pitch: 22, yaw: -8, roll: 20, lean: 10, torsoYaw: -8 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.42, 0.02], pitch: 22, yaw: -4, lean: 8, torsoYaw: -6 }),
        dur: 0.35,
        hold: 0.9,
        bind: true,
        caption: '…Zornhau навстречу: удар сбивает его клинок, связка'
      },
      {
        me: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.52, -0.02], pitch: 2, yaw: -6, lean: 14, torsoYaw: -8 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.45, 1.36, 0.02], pitch: 12, yaw: 30, lean: 6, torsoYaw: -6 }),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: 'Противник мягок в связке — остриё в лицо (Zornort)'
      }
    ]
  },

  krumphau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: inGuard('ochs'), hold: 0.7, caption: 'Противник в Ochs угрожает уколом' },
      {
        me: pose({ hilt: [0.1, 1.62, 0.3], pitch: 80, yaw: 20, lean: 4, torsoYaw: 26 }),
        opp: inGuard('ochs'),
        dur: 0.3,
        hold: 0.05,
        caption: 'Широкий шаг вправо…'
      },
      {
        me: pose({ leg: 'right', x: 0.55, z: 0.2, hilt: [0.6, 1.6, -0.15], pitch: -12, yaw: -20, roll: -30, lean: 12, torsoYaw: -20 }),
        opp: inGuard('ochs'),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…и удар со скрещёнными руками по его рукам'
      }
    ]
  },

  zwerchhau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: inGuard('vomTag'), hold: 0.6, caption: 'Противник в Vom Tag' },
      {
        me: pose({ hilt: [0.06, 1.74, 0.3], pitch: 6, yaw: 150, roll: 90, lean: 2, torsoYaw: 30 }),
        opp: pose({ leg: 'right', x: 0.15, hilt: [0.3, 1.66, 0.04], pitch: 62, lean: 6, torsoYaw: -6 }),
        dur: 0.35,
        hold: 0.05,
        caption: 'Он бьёт сверху — руки поднимаются над головой…'
      },
      {
        me: pose({ leg: 'right', x: 0.4, z: 0.18, hilt: [0.42, 1.78, 0.12], pitch: -6, yaw: -24, roll: 90, lean: 8, torsoYaw: -16 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.62, 0.02], pitch: 12, lean: 8, torsoYaw: -6 }),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…горизонтальный удар в голову: рукоять сама закрывает от удара'
      }
    ]
  },

  schielhau: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: inGuard('langort'), hold: 0.8, caption: 'Противник держит остриё вперёд (Langort / Pflug)' },
      {
        me: pose({ leg: 'right', x: 0.6, hilt: [0.55, 1.62, 0.04], pitch: -22, yaw: 6, roll: 180, lean: 12, torsoYaw: -6 }),
        opp: pose({ hilt: [0.6, 1.22, 0.02], pitch: -18, yaw: 14, lean: 10, torsoYaw: 4 }),
        dur: 0.4,
        hold: 1,
        hit: 'me',
        caption: 'Удар коротким лезвием поверх его клинка в плечо — остриё уходит в сторону'
      }
    ]
  },

  scheitelhau: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('vomTag'), opp: inGuard('alber'), hold: 0.8, caption: 'Противник в Alber ждёт атаки' },
      {
        me: pose({ leg: 'right', x: 0.45, hilt: [0.62, 1.5, 0], pitch: 5, lean: 14, torsoYaw: -8 }),
        opp: pose({ hilt: [0.36, 1.0, 0.04], pitch: -12, lean: 6 }),
        dur: 0.4,
        hold: 1,
        hit: 'me',
        caption: 'Вертикальный удар на полной длине — из Alber не успеть'
      }
    ]
  },

}
