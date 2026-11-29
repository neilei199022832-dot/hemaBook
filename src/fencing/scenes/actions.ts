import type { Scene } from '../types'
import { inGuard, oppIdle, pose } from '../poses'

const D = 2.3

/** Связка после встречных ударов сверху (как в Zornhau) */
const bindMe = () =>
  pose({ leg: 'right', x: 0.3, hilt: [0.5, 1.4, 0.02], pitch: 22, yaw: -8, roll: 20, lean: 10, torsoYaw: -8 })
const bindOpp = () =>
  pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.42, 0.02], pitch: 22, yaw: -4, lean: 8, torsoYaw: -6 })
/** Противник сильно давит в связке */
const bindOppStrong = () =>
  pose({ leg: 'right', x: 0.25, hilt: [0.56, 1.42, 0.06], pitch: 18, yaw: -10, lean: 14, torsoYaw: -6 })
/** Противник близко, меч в средней позиции */
const oppClose = (extra = {}) => oppIdle({ leg: 'right', x: 0.3, ...extra })

export const actionScenes: Record<string, Scene> = {
  // ── Уколы ──────────────────────────────────────────────────────────
  stich: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('ochs'), opp: oppIdle(), caption: 'Из Ochs остриё уже смотрит в лицо' },
      {
        me: pose({ x: 0.42, hilt: [0.6, 1.55, 0.08], pitch: -7, yaw: -4, lean: 12, torsoYaw: 14 }),
        opp: oppIdle(),
        dur: 0.3,
        hold: 0.7,
        hit: 'me',
        caption: 'Верхний укол — прямо с шагом'
      },
      { me: inGuard('pflug'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Возврат в Pflug' },
      {
        me: pose({ x: 0.42, hilt: [0.6, 1.2, 0.06], pitch: 12, yaw: -4, lean: 12, torsoYaw: 12 }),
        opp: oppIdle(),
        dur: 0.3,
        hold: 0.8,
        hit: 'me',
        caption: 'Нижний укол снизу вверх в грудь или лицо'
      }
    ]
  },

  ansetzen: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), hold: 0.6, caption: 'Ждём в Pflug, остриё на противнике' },
      {
        me: inGuard('pflug'),
        opp: inGuard('zornhut'),
        dur: 0.55,
        hold: 0.05,
        caption: 'Противник начинает большой замах…'
      },
      {
        me: pose({ x: 0.48, hilt: [0.62, 1.2, 0.06], pitch: 9, yaw: -4, lean: 14, torsoYaw: 10 }),
        opp: inGuard('zornhut'),
        dur: 0.3,
        hold: 1,
        hit: 'me',
        caption: '…и получает укол в открытое отверстие, не успев ударить'
      }
    ]
  },

  // ── Срезы ──────────────────────────────────────────────────────────
  schnitt: {
    distance: D,
    poster: 2,
    frames: [
      { me: bindMe(), opp: bindOpp(), hold: 0.6, bind: true, caption: 'Близкая дистанция, связка' },
      {
        me: pose({ leg: 'right', x: 0.42, hilt: [0.55, 1.6, 0.0], pitch: -14, yaw: -14, lean: 12, torsoYaw: -8 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.48, 1.42, 0.02], pitch: 22, lean: 8, torsoYaw: -6 }),
        dur: 0.45,
        hold: 0.6,
        caption: 'Лезвие ложится на руки противника…'
      },
      {
        me: pose({ leg: 'right', x: 0.48, hilt: [0.6, 1.35, 0.0], pitch: -24, yaw: -14, lean: 16, torsoYaw: -8 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.35, 1.15, 0.02], pitch: 6, lean: 6, torsoYaw: -6 }),
        dur: 0.45,
        hold: 1,
        caption: '…и режет, продавливая их вниз (верхний срез)'
      }
    ]
  },

  abschneiden: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), hold: 0.5, caption: 'Дистанция сокращается' },
      {
        me: pose({ x: 0.45, hilt: [0.48, 1.62, 0.06], pitch: 12, yaw: -6, lean: 8, torsoYaw: 10 }),
        opp: pose({ leg: 'right', x: 0.35, hilt: [0.05, 1.8, 0.06], pitch: 96, lean: 2, torsoYaw: -6 }),
        dur: 0.5,
        hold: 0.15,
        caption: 'Противник поднимает руки для удара…'
      },
      {
        me: pose({ x: 0.5, hilt: [0.5, 1.8, 0.05], pitch: 10, yaw: -6, roll: 180, lean: 10, torsoYaw: 10 }),
        opp: pose({ leg: 'right', x: 0.35, hilt: [-0.05, 1.86, 0.1], pitch: 110, lean: -4, torsoYaw: -6 }),
        dur: 0.3,
        hold: 1,
        caption: '…и встречает срез снизу по рукам — атака прервана'
      }
    ]
  },

  'hende-druecken': {
    distance: D,
    poster: 2,
    frames: [
      { me: bindMe(), opp: bindOpp(), hold: 0.5, bind: true, caption: 'Связка на близкой дистанции' },
      {
        me: pose({ leg: 'right', x: 0.42, hilt: [0.55, 1.5, 0.0], pitch: -6, yaw: -16, roll: 90, lean: 12, torsoYaw: -8 }),
        opp: bindOpp(),
        dur: 0.4,
        hold: 0.4,
        caption: 'Лезвие — на его предплечья'
      },
      {
        me: pose({ leg: 'right', x: 0.55, hilt: [0.6, 1.3, 0.0], pitch: -12, yaw: -16, roll: 90, lean: 18, torsoYaw: -8 }),
        opp: pose({ leg: 'right', x: 0.12, hilt: [0.28, 1.12, 0.04], pitch: 18, yaw: 10, lean: -6, torsoYaw: -6 }),
        dur: 0.5,
        hold: 1,
        caption: 'Давление вперёд и вниз: руки прижаты, ударить он не может'
      }
    ]
  },

  // ── Защиты ─────────────────────────────────────────────────────────
  versetzen: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: inGuard('vomTag'), hold: 0.6, caption: 'Противник собирается бить сверху' },
      {
        me: inGuard('vomTagShoulder'),
        opp: pose({ leg: 'right', x: 0.15, hilt: [0.3, 1.66, 0.04], pitch: 62, lean: 6, torsoYaw: -6 }),
        dur: 0.35,
        hold: 0.05,
        caption: 'Он бьёт…'
      },
      {
        me: pose({ leg: 'right', x: 0.42, hilt: [0.55, 1.55, 0.02], pitch: 4, yaw: -10, roll: 20, lean: 12, torsoYaw: -8 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.45, 1.36, 0.0], pitch: 12, yaw: 32, lean: 6, torsoYaw: -6 }),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…а встречный удар одновременно закрывает линию и попадает'
      }
    ]
  },

  absetzen: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: inGuard('ochs'), hold: 0.6, caption: 'Противник в Ochs готовит укол' },
      {
        me: pose({ x: 0.22, hilt: [0.42, 1.42, -0.08], pitch: 5, yaw: 6, roll: 60, lean: 8, torsoYaw: 0 }),
        opp: pose({ x: 0.3, hilt: [0.5, 1.52, 0.08], pitch: -6, yaw: 16, lean: 10, torsoYaw: 14 }),
        dur: 0.35,
        hold: 0.5,
        bind: true,
        caption: 'Его укол отводится сильной частью клинка в сторону…'
      },
      {
        me: pose({ x: 0.42, hilt: [0.56, 1.52, -0.04], pitch: 0, yaw: 0, roll: 60, lean: 12, torsoYaw: 0 }),
        opp: pose({ x: 0.3, hilt: [0.5, 1.46, 0.08], pitch: -8, yaw: 24, lean: 10, torsoYaw: 14 }),
        dur: 0.3,
        hold: 1,
        hit: 'me',
        caption: '…а наше остриё в то же время входит в лицо'
      }
    ]
  },

  nachreisen: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: oppIdle(), hold: 0.5, caption: 'Обе стороны на дистанции' },
      {
        me: inGuard('vomTagShoulder'),
        opp: inGuard('zornhut', { x: 0.1 }),
        dur: 0.55,
        hold: 0.05,
        caption: 'Противник делает большой замах…'
      },
      {
        me: pose({ leg: 'right', x: 0.5, hilt: [0.55, 1.5, 0.0], pitch: 2, lean: 14, torsoYaw: -8 }),
        opp: inGuard('zornhut', { x: 0.1 }),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…и пока его меч сзади, удар вдогонку в открытую голову'
      }
    ]
  },

  ueberlaufen: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('vomTag'), opp: inGuard('wechsel'), hold: 0.6, caption: 'Противник целит в нижние отверстия' },
      {
        me: pose({ x: 0.12, hilt: [0.75, 1.5, 0.0], pitch: 2, lean: 18, wide: 0.6, torsoYaw: 4 }),
        opp: pose({ leg: 'right', x: 0.42, hilt: [0.45, 0.92, 0.05], pitch: -26, yaw: -6, lean: 14, torsoYaw: -6 }),
        dur: 0.4,
        hold: 1,
        hit: 'me',
        caption: 'Передняя нога убрана, длинный удар сверху приходит первым'
      }
    ]
  },

  // ── Работа в связке ────────────────────────────────────────────────
  winden: {
    distance: D,
    poster: 2,
    frames: [
      { me: bindMe(), opp: bindOpp(), hold: 0.7, bind: true, caption: 'Связка после встречных ударов' },
      {
        me: pose({ leg: 'right', x: 0.32, hilt: [0.45, 1.7, -0.04], pitch: -10, yaw: -10, roll: 90, lean: 10, torsoYaw: -4 }),
        opp: bindOpp(),
        dur: 0.5,
        hold: 0.5,
        bind: true,
        caption: 'Навивание: рукоять поднимается, клинок не теряет контакт'
      },
      {
        me: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.72, -0.04], pitch: -12, yaw: -6, roll: 90, lean: 14, torsoYaw: -4 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.48, 1.36, 0.02], pitch: 16, yaw: 12, lean: 8, torsoYaw: -6 }),
        dur: 0.3,
        hold: 1,
        hit: 'me',
        caption: 'Остриё сверху в лицо'
      }
    ]
  },

  haengen: {
    distance: D,
    poster: 1,
    frames: [
      { me: bindMe(), opp: bindOpp(), hold: 0.6, bind: true, caption: 'Связка' },
      {
        me: pose({ leg: 'right', x: 0.32, hilt: [0.42, 1.78, 0.1], pitch: -26, yaw: -8, roll: 90, lean: 8, torsoYaw: -4 }),
        opp: bindOpp(),
        dur: 0.5,
        hold: 1,
        bind: true,
        caption: 'Верхнее висящее: рукоять высоко, остриё свисает к лицу'
      },
      {
        me: pose({ leg: 'right', x: 0.32, hilt: [0.36, 1.08, 0.14], pitch: 30, yaw: -8, lean: 10, torsoYaw: -6 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.5, 1.3, 0.02], pitch: 14, yaw: -4, lean: 8, torsoYaw: -6 }),
        dur: 0.55,
        hold: 1,
        bind: true,
        caption: 'Нижнее висящее: рукоять низко, остриё снизу вверх'
      }
    ]
  },

  durchwechseln: {
    distance: D,
    poster: 2,
    frames: [
      { me: oppIdle(), opp: inGuard('vomTag'), hold: 0.5, caption: 'Противник бьёт не в тело, а по нашему клинку' },
      {
        me: pose({ x: 0.1, hilt: [0.38, 1.22, 0.14], pitch: -28, yaw: 26, lean: 8, torsoYaw: 8 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.48, 1.3, 0.02], pitch: -8, yaw: -6, lean: 10, torsoYaw: -6 }),
        dur: 0.4,
        hold: 0.15,
        caption: 'Остриё ныряет под его клинок — удар уходит в пустоту…'
      },
      {
        me: pose({ x: 0.42, hilt: [0.55, 1.5, -0.12], pitch: 4, yaw: -2, lean: 12, torsoYaw: 0 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.45, 1.1, 0.02], pitch: -22, yaw: -6, lean: 12, torsoYaw: -6 }),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…и колет с другой стороны'
      }
    ]
  },

  zucken: {
    distance: D,
    poster: 2,
    frames: [
      { me: bindMe(), opp: bindOppStrong(), hold: 0.7, bind: true, caption: 'Противник сильно давит в связке' },
      {
        me: pose({ leg: 'right', x: 0.1, hilt: [0.16, 1.32, 0.18], pitch: 32, yaw: 12, lean: 0, torsoYaw: 6 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.3, 0.04], pitch: 2, yaw: -10, lean: 16, torsoYaw: -6 }),
        dur: 0.3,
        hold: 0.1,
        caption: 'Рывок: меч резко уходит назад, его давление проваливается…'
      },
      {
        me: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.55, -0.12], pitch: 2, yaw: -4, lean: 14, torsoYaw: -6 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.18, 0.04], pitch: -14, yaw: -10, lean: 16, torsoYaw: -6 }),
        dur: 0.3,
        hold: 1,
        hit: 'me',
        caption: '…и укол с другой стороны'
      }
    ]
  },

  abnehmen: {
    distance: D,
    poster: 2,
    frames: [
      { me: bindMe(), opp: bindOppStrong(), hold: 0.7, bind: true, caption: 'Противник твёрд в связке' },
      {
        me: pose({ leg: 'right', x: 0.3, hilt: [0.3, 1.8, -0.08], pitch: 95, yaw: -10, lean: 6, torsoYaw: -10 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.32, 0.04], pitch: 4, yaw: -10, lean: 16, torsoYaw: -6 }),
        dur: 0.35,
        hold: 0.05,
        caption: 'Клинок снимается вверх со связки…'
      },
      {
        me: pose({ leg: 'right', x: 0.45, hilt: [0.55, 1.5, -0.14], pitch: 0, yaw: 6, roll: -30, lean: 14, torsoYaw: -10 }),
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.2, 0.04], pitch: -12, yaw: -10, lean: 16, torsoYaw: -6 }),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…и рубит в голову с другой стороны'
      }
    ]
  },

  duplieren: {
    distance: D,
    poster: 1,
    frames: [
      { me: bindMe(), opp: bindOppStrong(), hold: 0.8, bind: true, caption: 'Противник жёстко держит связку' },
      {
        me: pose({ leg: 'right', x: 0.42, hilt: [0.62, 1.55, 0.04], pitch: -6, yaw: 24, roll: 180, lean: 14, torsoYaw: -6 }),
        opp: bindOppStrong(),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: 'Рукоять вперёд — короткое лезвие бьёт за его клинком в голову'
      }
    ]
  },

  mutieren: {
    distance: D,
    poster: 2,
    frames: [
      { me: bindMe(), opp: bindOppStrong(), hold: 0.7, bind: true, caption: 'Противник жёстко держит связку' },
      {
        me: pose({ leg: 'right', x: 0.35, hilt: [0.45, 1.75, 0.04], pitch: -28, yaw: -4, roll: 90, lean: 10, torsoYaw: -4 }),
        opp: bindOppStrong(),
        dur: 0.4,
        hold: 0.3,
        bind: true,
        caption: 'Клинок навивается поверх его меча…'
      },
      {
        me: pose({ leg: 'right', x: 0.5, hilt: [0.6, 1.55, 0.0], pitch: -34, yaw: -2, roll: 90, lean: 16, torsoYaw: -4 }),
        opp: bindOppStrong(),
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…и остриё уходит в нижнее отверстие'
      }
    ]
  },

  sprechfenster: {
    distance: D,
    poster: 1,
    frames: [
      { me: bindMe(), opp: bindOpp(), hold: 0.5, bind: true, caption: 'Связка' },
      {
        me: pose({ leg: 'right', x: 0.32, hilt: [0.62, 1.45, 0.02], pitch: 12, yaw: -6, lean: 12, torsoYaw: -4 }),
        opp: bindOpp(),
        dur: 0.5,
        hold: 1.2,
        bind: true,
        caption: 'Руки вытянуты, клинки в контакте — чувствуем, что он сделает'
      },
      {
        me: pose({ leg: 'right', x: 0.46, hilt: [0.64, 1.55, 0.02], pitch: 2, yaw: -4, lean: 14, torsoYaw: -4 }),
        opp: pose({ leg: 'right', x: 0.2, hilt: [0.2, 1.62, 0.12], pitch: 75, yaw: 8, lean: 4, torsoYaw: -6 }),
        dur: 0.3,
        hold: 1,
        hit: 'me',
        caption: 'Он снимает клинок для удара — остриё сразу в лицо'
      }
    ]
  },

  // ── Борьба у меча ─────────────────────────────────────────────────
  durchlaufen: {
    distance: D,
    poster: 2,
    frames: [
      { me: oppIdle(), opp: inGuard('vomTag'), hold: 0.5, caption: 'Противник бьёт высоко и сильно' },
      {
        me: pose({ leg: 'right', x: 0.8, height: 0.74, hilt: [0.48, 1.74, 0.1], pitch: 70, yaw: 6, lean: 24, torsoYaw: -6 }),
        opp: pose({ leg: 'right', x: 0.25, hilt: [0.4, 1.85, 0.04], pitch: 55, lean: 4, torsoYaw: -6 }),
        dur: 0.45,
        hold: 0.3,
        caption: 'Нырок с шагом под его поднятые руки…'
      },
      {
        me: pose({ leg: 'right', x: 1.0, height: 0.76, hilt: [0.36, 1.72, -0.06], pitch: 120, yaw: 10, lean: 20, torsoYaw: -20 }),
        opp: pose({ leg: 'right', x: 0.15, height: 0.8, hilt: [0.2, 1.75, 0.0], pitch: 80, lean: -22, torsoYaw: -6, wide: 0.8 }),
        dur: 0.5,
        hold: 1,
        caption: '…захват корпуса и бросок через бедро'
      }
    ]
  }
}
