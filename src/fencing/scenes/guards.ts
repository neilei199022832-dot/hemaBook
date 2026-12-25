import type { Scene } from '../types'
import { BIND, inGuard, oppIdle } from '../poses'
import { G } from '../germanPoses'

const D = 2.3

export const guardScenes: Record<string, Scene> = {
  'vom-tag': {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('vomTag'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Vom Tag: меч поднят над головой' },
      {
        me: G.oberhau,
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
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('ochs'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Ochs: рукоять у виска, остриё в лицо' },
      {
        me: G.stichHigh,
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
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('pflug'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Pflug: навершие у правого бедра, остриё — в лицо противнику' },
      {
        me: G.stichLow,
        opp: oppIdle(),
        dur: 0.35,
        hold: 0.8,
        hit: 'me',
        caption: 'Угроза: укол снизу в лицо'
      }
    ]
  },

  alber: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      {
        me: inGuard('alber'),
        opp: inGuard('vomTag'),
        dur: 0.7,
        hold: 0.8,
        caption: 'Alber: остриё у земли, верх открыт как приманка'
      },
      {
        me: G.alberCatch.me,
        opp: G.alberCatch.opp,
        dur: 0.4,
        hold: 0.5,
        bind: true,
        caption: 'Противник бьёт сверху — меч поднимается навстречу коротким лезвием'
      },
      {
        me: G.abnUp,
        opp: BIND.strong,
        dur: 0.35,
        hold: 0.05,
        caption: 'Он давит вниз — меч срывается с его клинка…'
      },
      {
        me: G.abnehmen,
        opp: G.strongFalls,
        dur: 0.35,
        hold: 0.8,
        hit: 'me',
        caption: '…и бьёт в голову с другой стороны'
      }
    ]
  },

  langort: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('langort'), opp: oppIdle(), dur: 0.6, hold: 0.9, caption: 'Langort: руки вытянуты, противник на дистанции' },
      {
        me: G.stichLong,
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
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('zornhut'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Zornhut: меч заведён за плечо' },
      {
        me: G.diagonal,
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.8,
        hit: 'me',
        caption: 'Мощный диагональный удар сверху в голову'
      }
    ]
  },

  schrankhut: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      {
        me: inGuard('schrankhut'),
        opp: inGuard('vomTag'),
        dur: 0.7,
        hold: 0.8,
        caption: 'Schrankhut слева: кисти скрещены, остриё у земли, правый бок открыт'
      },
      {
        me: G.schrankhutRise,
        opp: G.oberhauMid,
        dur: 0.35,
        hold: 0,
        caption: 'Противник бьёт в открытый бок — меч взлетает…'
      },
      {
        me: G.schrankhut.me,
        opp: G.schrankhut.opp,
        dur: 0.38,
        hold: 0.9,
        hit: 'me',
        zone: 'arms',
        caption: '…и с прыжком левой ноги с линии падает коротким лезвием на его кисти'
      }
    ]
  },

  nebenhut: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('nebenhut'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Nebenhut: меч у правого бока, остриё к земле назад' },
      {
        me: G.unterhau,
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.8,
        hit: 'me',
        zone: 'arms',
        caption: 'Неожиданный удар снизу по рукам'
      }
    ]
  },

  wechsel: {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('wechsel', { x: 0.35 }), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Wechsel: шаг правой, остриё у земли сбоку' },
      {
        me: G.unterhau,
        opp: oppIdle(),
        dur: 0.45,
        hold: 0.8,
        hit: 'me',
        zone: 'arms',
        caption: 'Удар снизу вверх по рукам'
      }
    ]
  }
}
