import type { Scene } from '../types'
import { BIND, inGuard, oppIdle, pose } from '../poses'
import { G } from '../germanPoses'

const D = 2.3

export const strikeScenes: Record<string, Scene> = {
  // ── Базовые удары ──────────────────────────────────────────────────
  oberhau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('vomTag'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Замах: меч в Vom Tag' },
      {
        me: G.oberhau,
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
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      {
        me: G.mittelWind,
        opp: oppIdle(),
        dur: 0.6,
        hold: 0.4,
        caption: 'Замах вправо, клинок горизонтально'
      },
      {
        me: G.mittelhau,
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
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('wechsel', { x: 0.35 }), opp: oppIdle(), dur: 0.6, hold: 0.4, caption: 'Меч опущен в Wechsel' },
      {
        me: G.unterhau,
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.9,
        hit: 'me',
        zone: 'arms',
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
        opp: G.oberhauMid,
        dur: 0.35,
        hold: 0.05,
        caption: 'Противник бьёт сверху…'
      },
      {
        me: BIND.striker,
        opp: BIND.bound,
        dur: 0.35,
        hold: 0.9,
        bind: true,
        caption: '…Zornhau навстречу: удар сбивает его клинок, связка'
      },
      {
        me: BIND.zornort,
        opp: BIND.deflected,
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
      { me: inGuard('vomTagShoulder'), opp: G.ochsLeft, hold: 0.7, caption: 'Противник в Ochs слева угрожает уколом' },
      {
        me: pose({ hilt: [0.1, 1.62, 0.3], pitch: 80, yaw: 20, lean: 4, torsoYaw: 26 }),
        opp: G.ochsLeft,
        dur: 0.3,
        hold: 0.05,
        caption: 'Замах — и широкий шаг правой ногой вправо…'
      },
      {
        me: G.krump,
        opp: G.ochsLeft,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        zone: 'arms',
        caption: '…удар длинным лезвием со скрещёнными руками по его кистям'
      }
    ]
  },

  zwerchhau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: inGuard('vomTag'), hold: 0.6, caption: 'Противник в Vom Tag' },
      {
        me: G.zwerchWind,
        opp: G.oberhauMid,
        dur: 0.35,
        hold: 0.05,
        caption: 'Он бьёт сверху — рукоять поднимается перед головой, большой палец снизу…'
      },
      {
        me: G.zwerch.me,
        opp: G.zwerch.opp,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        bind: true,
        caption: '…его удар пойман сильной частью, а короткое лезвие — уже в голове'
      }
    ]
  },

  schielhau: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: inGuard('langort'), hold: 0.8, caption: 'Противник в Langort: остриё вперёд' },
      {
        me: G.schielBlade.me,
        opp: G.schielBlade.opp,
        dur: 0.4,
        hold: 0.15,
        bind: true,
        caption: 'Меч проворачивается: удар коротким лезвием сверху по его клинку…'
      },
      {
        me: G.schiel.me,
        opp: G.schiel.opp,
        dur: 0.28,
        hold: 1,
        hit: 'me',
        bind: true,
        caption: '…и с шагом правой остриё входит в шею, не отпуская его меч'
      }
    ]
  },

  scheitelhau: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('vomTag'), opp: inGuard('alber'), hold: 0.8, caption: 'Противник в Alber ждёт атаки' },
      {
        me: G.scheitel.me,
        opp: G.scheitel.opp,
        dur: 0.4,
        hold: 0.9,
        hit: 'me',
        caption: 'Длинный вертикальный удар в голову — из Alber не успеть'
      },
      { me: inGuard('vomTag'), opp: inGuard('alber'), dur: 0.6, hold: 0.4, caption: 'А если он успеет закрыться?' },
      {
        me: G.krone.me,
        opp: G.krone.opp,
        dur: 0.4,
        hold: 0.5,
        bind: true,
        caption: '«Корона»: он поднял над головой и гарду, и остриё'
      },
      {
        me: G.kroneStich.me,
        opp: G.kroneStich.opp,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        zone: 'body',
        caption: 'Руки остаются высоко, навершие вверх — остриё опускается через гарду в грудь'
      }
    ]
  },

}
