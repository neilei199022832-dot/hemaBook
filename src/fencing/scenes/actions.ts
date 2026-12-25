import type { Scene } from '../types'
import { BIND, inGuard, oppIdle, pose } from '../poses'
import { G } from '../germanPoses'

const D = 2.3

export const actionScenes: Record<string, Scene> = {
  // ── Уколы ──────────────────────────────────────────────────────────
  stich: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('ochs'), opp: oppIdle(), caption: 'Из Ochs остриё уже смотрит в лицо' },
      {
        me: G.stichHigh,
        opp: oppIdle(),
        dur: 0.3,
        hold: 0.7,
        hit: 'me',
        caption: 'Верхний укол — прямо с шагом'
      },
      { me: inGuard('pflug'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Возврат в Pflug' },
      {
        me: G.stichLow,
        opp: oppIdle(),
        dur: 0.3,
        hold: 0.8,
        hit: 'me',
        caption: 'Нижний укол: снизу вверх в лицо'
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
        me: G.ansetzenLow,
        opp: inGuard('zornhut'),
        dur: 0.3,
        hold: 1,
        hit: 'me',
        zone: 'body',
        caption: '…и получает укол в открытую зону, не успев ударить'
      }
    ]
  },

  // ── Срезы ──────────────────────────────────────────────────────────
  schnitt: {
    distance: D,
    poster: 3,
    frames: [
      { me: BIND.striker, opp: BIND.bound, hold: 0.6, bind: true, caption: 'Связка на близкой дистанции' },
      {
        me: G.leaves.me,
        opp: G.leaves.opp,
        dur: 0.35,
        hold: 0.05,
        caption: 'Противник уходит с клинка, чтобы ударить с другой стороны…'
      },
      {
        me: G.sliceTop.me,
        opp: G.sliceTop.opp,
        dur: 0.3,
        hold: 0.5,
        caption: '…длинное лезвие падает сверху на обе его руки'
      },
      {
        me: G.slicePress.me,
        opp: G.slicePress.opp,
        dur: 0.45,
        hold: 1,
        caption: 'Верхний срез: клинок режет и отжимает руки от себя'
      }
    ]
  },

  abschneiden: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), hold: 0.5, caption: 'Дистанция сокращается' },
      {
        me: G.sliceUnder.me,
        opp: G.sliceUnder.opp,
        dur: 0.5,
        hold: 0.3,
        caption: 'Он врывается с поднятыми руками — лезвие ложится снизу, под навершием…'
      },
      {
        me: G.sliceLift.me,
        opp: G.sliceLift.opp,
        dur: 0.4,
        hold: 1,
        caption: '…и нажим вверх: срез по предплечьям, удар сорван'
      }
    ]
  },

  'hende-druecken': {
    distance: D,
    poster: 2,
    frames: [
      { me: BIND.striker, opp: BIND.bound, hold: 0.5, bind: true, caption: 'Связка на близкой дистанции' },
      {
        me: G.handsUnder.me,
        opp: G.handsUnder.opp,
        dur: 0.45,
        hold: 0.4,
        caption: 'Он врывается, подняв руки, — нижний срез под навершием и нажим вверх'
      },
      {
        me: G.handsOver.me,
        opp: G.handsOver.opp,
        dur: 0.5,
        hold: 1,
        caption: 'Шаг левой к его правой стороне: верхний срез отжимает руки вниз'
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
        opp: G.oberhauMid,
        dur: 0.35,
        hold: 0.05,
        caption: 'Он бьёт…'
      },
      {
        me: G.versetzen.me,
        opp: G.versetzen.opp,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        bind: true,
        caption: '…а встречный удар одновременно закрывает линию и попадает'
      }
    ]
  },

  absetzen: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: inGuard('ochs'), hold: 0.6, caption: 'Pflug справа: левый бок открыт, противник в Ochs готовит укол' },
      {
        me: G.absetzenBind.me,
        opp: G.absetzenBind.opp,
        dur: 0.35,
        hold: 0.3,
        bind: true,
        caption: 'Меч навивается влево: короткое лезвие отводит его укол…'
      },
      {
        me: G.absetzen.me,
        opp: G.absetzen.opp,
        dur: 0.3,
        hold: 1,
        hit: 'me',
        bind: true,
        caption: '…и в то же время шаг правой — остриё входит в лицо'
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
        opp: G.bigWindup,
        dur: 0.55,
        hold: 0.05,
        caption: 'Противник делает большой замах…'
      },
      {
        me: G.nachreisen,
        opp: G.bigWindup,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: '…и пока его меч сзади, удар вдогонку в открытую голову'
      }
    ]
  },

  ueberlaufen: {
    // Ближе обычного: противник приходит сам, а боец отставляет ногу назад
    distance: D - 0.32,
    poster: 1,
    frames: [
      { me: inGuard('vomTag'), opp: inGuard('wechsel'), hold: 0.6, caption: 'Противник целит в нижние зоны' },
      {
        me: pose({ x: -0.2, hilt: [0.75, 1.5, 0.0], pitch: 2, lean: 18, wide: 0.6, torsoYaw: 4 }),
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
      { me: BIND.striker, opp: BIND.bound, hold: 0.7, bind: true, caption: 'Связка после встречных ударов' },
      {
        me: BIND.wind,
        opp: BIND.pushed,
        dur: 0.5,
        hold: 0.5,
        bind: true,
        caption: 'Навивание влево: рукоять поднимается в Ochs, короткое лезвие на его клинке'
      },
      {
        me: BIND.windHit,
        opp: BIND.pushed,
        dur: 0.3,
        hold: 1,
        hit: 'me',
        bind: true,
        caption: 'Клинок не теряет контакт — остриё сверху в лицо'
      }
    ]
  },

  haengen: {
    distance: D,
    poster: 1,
    frames: [
      { me: BIND.striker, opp: BIND.bound, hold: 0.6, bind: true, caption: 'Связка' },
      {
        me: BIND.wind,
        opp: BIND.pushed,
        dur: 0.5,
        hold: 1,
        bind: true,
        caption: 'Верхнее висящее — Ochs: рукоять высоко, остриё свисает к лицу'
      },
      {
        me: G.hangLow.me,
        opp: G.hangLow.opp,
        dur: 0.55,
        hold: 1,
        bind: true,
        caption: 'Нижнее висящее — Pflug: навершие к земле, остриё снизу в лицо'
      }
    ]
  },

  durchwechseln: {
    distance: D,
    poster: 2,
    frames: [
      { me: oppIdle(), opp: inGuard('vomTag'), hold: 0.5, caption: 'Противник бьёт не в тело, а по нашему клинку' },
      {
        me: G.durchDip.me,
        opp: G.durchDip.opp,
        dur: 0.4,
        hold: 0.15,
        caption: 'Остриё ныряет под его клинок — удар уходит в пустоту…'
      },
      {
        me: G.durchwechseln.me,
        opp: G.durchwechseln.opp,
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
      { me: BIND.striker, opp: BIND.strong, hold: 0.7, bind: true, caption: 'Противник сильно давит в связке' },
      {
        me: G.zuckBack,
        opp: pose({ leg: 'right', x: 0.3, hilt: [0.58, 1.3, 0.04], pitch: 2, yaw: -10, lean: 16, torsoYaw: -6 }),
        dur: 0.3,
        hold: 0.1,
        caption: 'Рывок: меч резко уходит назад, его давление проваливается…'
      },
      {
        me: G.zucken,
        opp: G.strongFalls,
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
      { me: BIND.striker, opp: BIND.strong, hold: 0.7, bind: true, caption: 'Противник твёрд в связке' },
      {
        me: G.abnUp,
        opp: BIND.strong,
        dur: 0.35,
        hold: 0.05,
        caption: 'Клинок снимается вверх со связки…'
      },
      {
        me: G.abnehmen,
        opp: G.strongFalls,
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
      { me: BIND.striker, opp: BIND.strong, hold: 0.8, bind: true, caption: 'Противник жёстко держит связку' },
      {
        me: G.duplieren,
        opp: BIND.strong,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        caption: 'Навершие под правую руку: длинное лезвие бьёт за его клинком в голову'
      }
    ]
  },

  mutieren: {
    distance: D,
    poster: 2,
    frames: [
      { me: BIND.striker, opp: BIND.bound, hold: 0.7, bind: true, caption: 'Противник закрылся, но мягок в связке' },
      {
        me: G.mutWind.me,
        opp: G.mutWind.opp,
        dur: 0.4,
        hold: 0.3,
        bind: true,
        caption: 'Короткое лезвие — на его клинок, руки вверх, меч переваливается через него…'
      },
      {
        me: G.mutieren.me,
        opp: G.mutieren.opp,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        zone: 'body',
        bind: true,
        caption: '…и остриё уходит в нижнюю зону'
      }
    ]
  },

  sprechfenster: {
    distance: D,
    poster: 1,
    frames: [
      { me: BIND.striker, opp: BIND.bound, hold: 0.5, bind: true, caption: 'Связка' },
      {
        me: pose({ leg: 'right', x: 0.32, hilt: [0.62, 1.45, 0.02], pitch: 12, yaw: -2, lean: 12, torsoYaw: -4 }),
        opp: BIND.bound,
        dur: 0.5,
        hold: 1.2,
        bind: true,
        caption: 'Руки вытянуты, клинки в контакте — чувствуем, что он сделает'
      },
      {
        me: G.sprechfenster.me,
        opp: G.sprechfenster.opp,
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
      { me: BIND.striker, opp: BIND.bound, hold: 0.5, bind: true, caption: 'Связка: противник наседает, чтобы продавить сверху' },
      {
        me: G.runUnder.me,
        opp: G.runUnder.opp,
        dur: 0.5,
        hold: 0.2,
        caption: 'Он поднял руки: клинок за спину, голова ныряет под его правую руку…'
      },
      {
        me: G.runBehind.me,
        opp: G.runBehind.opp,
        dur: 0.45,
        hold: 0.3,
        caption: '…правая нога встаёт за его правую, правая рука обхватывает корпус спереди…'
      },
      {
        me: G.runThrow.me,
        opp: G.runThrow.opp,
        dur: 0.45,
        hold: 0.9,
        caption: '…и бросок назад через правое бедро'
      },
      {
        me: inGuard('vomTag', { leg: 'right', x: 1.46, z: -0.42 }),
        opp: G.runThrow.opp,
        dur: 0.5,
        hold: 0.3,
        caption: 'Меч сразу готов к удару'
      }
    ]
  }
}
