import type { Pose, Scene } from '../types'
import { inGuard, oppIdle, type GuardName } from '../poses'
import { F } from '../fiorePoses'

const D = 2.3

/** Стойка: выход из нейтрали, выдержка и характерное действие из неё */
const guardScene = (g: GuardName, caption: string, action: Pose, actionCaption: string, hit = true): Scene => ({
  distance: D,
  poster: 1,
  frames: [
    { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
    { me: inGuard(g), opp: oppIdle(), dur: 0.7, hold: 0.9, caption },
    { me: action, opp: oppIdle(), dur: 0.42, hold: 0.8, hit: hit ? 'me' : undefined, caption: actionCaption }
  ]
})

export const fioreScenes: Record<string, Scene> = {
  // ── Стойки ──
  'posta-di-donna': guardScene('donna', 'Posta di Donna: меч на правом плече', F.fendenteHit, 'Из неё — сильный фенденте с шагом'),
  'posta-di-donna-sinistra': guardScene(
    'donnaLeft',
    'Posta di Donna la Sinestra: меч на левом плече',
    F.mezzanoHit,
    'Удар слева — роверсо'
  ),
  'posta-di-finestra': guardScene('finestra', 'Posta di Finestra: рукоять у виска, остриё на противника', F.puntaHit, 'Укол из «окна»'),
  'posta-longa': guardScene('longa', 'Posta Longa: руки и остриё вытянуты вперёд', F.puntaHit, 'Остриё уже на линии — укол с шагом'),
  'tutta-porta-di-ferro': guardScene(
    'tuttaPorta',
    'Tutta Porta di Ferro: рукоять у правого бедра, остриё вниз',
    F.sottanoHit,
    'Снизу — защита и удар вверх'
  ),
  'mezza-porta-di-ferro': guardScene('mezzaPorta', 'Mezza Porta di Ferro: руки внизу по центру', F.dentePunta, 'Укол снизу вверх'),
  'dente-di-zenghiaro': {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('dente'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Dente di Zenghiaro: руки у левого бедра' },
      { me: F.dentePunta, opp: oppIdle(), dur: 0.38, hold: 0.4, hit: 'me', caption: 'Укол снизу вверх, как бьёт кабан…' },
      { me: inGuard('donna', { leg: 'right', x: 0.4 }), opp: oppIdle(), dur: 0.35, hold: 0.05, caption: '…меч поднимается…' },
      { me: F.fendenteHit, opp: oppIdle(), dur: 0.32, hold: 0.8, hit: 'me', caption: '…и возвращается фенденте в голову' }
    ]
  },
  'posta-breve': guardScene('breve', 'Posta Breve: руки у груди, остриё на противника', F.puntaHit, 'Короткий быстрый укол'),
  'coda-longa': guardScene('codaLonga', 'Coda Longa: меч сзади, остриё к земле', F.sottanoHit, 'Из «хвоста» — удар снизу'),
  'posta-di-bicorno': guardScene('bicorno', 'Posta di Bicorno: руки у груди, крестовина вертикально', F.puntaHit, 'Укол прямо по линии'),
  'posta-frontale': guardScene('frontale', 'Posta Frontale (Corona): клинок вертикально перед лицом', F.fendenteHit, 'Из «короны» — удар сверху'),

  // ── Удары ──
  fendente: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('donna'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Posta di Donna — меч на плече' },
      { me: F.fendenteHit, opp: oppIdle(), dur: 0.36, hold: 0.25, hit: 'me', caption: 'Фенденте: удар сверху до зубов…' },
      { me: F.fendenteEnd, opp: oppIdle(), dur: 0.32, hold: 0.8, caption: '…и меч проходит до Dente di Zenghiaro' }
    ]
  },
  sottano: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('tuttaPorta'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Tutta Porta di Ferro' },
      { me: F.sottanoHit, opp: oppIdle(), dur: 0.36, hold: 0.25, hit: 'me', caption: 'Соттано: удар снизу от колена…' },
      { me: F.sottanoEnd, opp: oppIdle(), dur: 0.32, hold: 0.8, caption: '…и меч приходит в Posta di Finestra' }
    ]
  },
  mezzano: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: F.mezzanoWind, opp: oppIdle(), dur: 0.6, hold: 0.4, caption: 'Замах из Posta di Donna' },
      { me: F.mezzanoHit, opp: oppIdle(), dur: 0.4, hold: 0.9, hit: 'me', caption: 'Медзано: поперечный удар между коленом и головой' }
    ]
  },
  punta: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('neutral'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('breve'), opp: oppIdle(), dur: 0.5, hold: 0.4, caption: 'Posta Breve' },
      { me: F.puntaHit, opp: oppIdle(), dur: 0.3, hold: 0.9, hit: 'me', caption: 'Пунта: остриё по прямой в лицо или грудь' }
    ]
  },

  // ── Защиты ──
  'scambiar-di-punta': {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('tuttaPorta'), opp: inGuard('breve'), hold: 0.5, caption: 'Ждём в Tutta Porta di Ferro' },
      { me: inGuard('tuttaPorta'), opp: F.oppThrust, dur: 0.4, hold: 0.05, caption: 'Противник колет…' },
      {
        me: F.scambio,
        opp: F.oppThrustDeflected,
        dur: 0.35,
        hold: 1,
        hit: 'me',
        bind: true,
        caption: '…шаг вправо, руки низко, остриё высоко: его укол уходит, наш входит'
      }
    ]
  },
  'rompere-di-punta': {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('donna'), opp: inGuard('breve'), hold: 0.5, caption: 'Ждём в Posta di Donna' },
      { me: inGuard('donna'), opp: F.oppThrust, dur: 0.4, hold: 0.05, caption: 'Противник колет…' },
      { me: F.rompere, opp: F.oppBeatenLow, dur: 0.3, hold: 0.3, bind: true, caption: '…удар сверху сбивает укол к земле…' },
      { me: F.villanoHit, opp: F.oppBeatenLow, dur: 0.32, hold: 0.9, hit: 'me', caption: '…и сразу удар в голову' }
    ]
  },
  'colpo-di-villano': {
    distance: D,
    poster: 3,
    frames: [
      { me: inGuard('mezzaPorta'), opp: oppIdle(), hold: 0.4, caption: 'Короткая стойка, левая нога впереди' },
      { me: inGuard('mezzaPorta'), opp: F.villanoWind, dur: 0.5, hold: 0.1, caption: 'Крестьянин замахивается со всей силы…' },
      { me: F.villanoMeet, opp: F.villanoMid, dur: 0.32, hold: 0.15, bind: true, caption: '…шаг влево-вперёд, встречаем клинок серединой…' },
      { me: F.villanoMeet, opp: F.villanoDown, dur: 0.3, hold: 0.15, caption: '…и даём ему скатиться к земле' },
      { me: F.villanoHit, opp: F.villanoDown, dur: 0.32, hold: 0.9, hit: 'me', caption: 'Удар в голову, пока он открыт' }
    ]
  },

  // ── Связка и тесная игра ──
  incrosare: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('tuttaPorta'), opp: inGuard('donna'), hold: 0.5, caption: 'Tutta Porta di Ferro против Posta di Donna' },
      { me: F.incrosa, opp: F.oppIncrosa, dur: 0.38, hold: 0.4, bind: true, caption: 'Удар встречен: клинки скрещены серединой' },
      { me: F.incrosaArms, opp: F.oppIncrosa, dur: 0.3, hold: 0.2, caption: 'Клинок скользит по его рукам…' },
      { me: F.incrosaPetto, opp: F.oppIncrosa, dur: 0.32, hold: 0.9, hit: 'me', caption: '…шаг с линии и укол в грудь' }
    ]
  },
  'colpo-di-pomo': {
    distance: D,
    poster: 2,
    frames: [
      { me: F.incrosa, opp: F.oppIncrosa, hold: 0.5, bind: true, caption: 'Клинки скрещены вблизи' },
      { me: F.pomo, opp: F.oppPomoHit, dur: 0.35, hold: 0.9, caption: 'Шаг вперёд — удар навершием в лицо' }
    ]
  }
}
