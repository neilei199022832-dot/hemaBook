import type { HitZone, Pose, Scene } from '../types'
import { inGuard, oppIdle, type GuardName } from '../poses'
import { F } from '../fiorePoses'

const D = 2.3

/** Стойка: выход из нейтрали, выдержка и характерное действие из неё */
const guardScene = (g: GuardName, caption: string, action: Pose, actionCaption: string, zone?: HitZone): Scene => ({
  distance: D,
  poster: 1,
  frames: [
    { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
    { me: inGuard(g), opp: oppIdle(), dur: 0.7, hold: 0.9, caption },
    { me: action, opp: oppIdle(), dur: 0.42, hold: 0.8, hit: 'me', zone, caption: actionCaption }
  ]
})

export const fioreScenes: Record<string, Scene> = {
  // ── Стойки ──
  'posta-di-donna': guardScene('donna', 'Posta di Donna: меч на правом плече, клинок за спиной', F.fendenteHit, 'Из неё — сильный фенденте с шагом'),
  'posta-di-donna-sinistra': guardScene(
    'donnaLeft',
    'Posta di Donna la Sinestra: меч на левом плече, впереди правая нога',
    F.roversoHit,
    'Удар слева сверху — роверсо, с шагом левой'
  ),
  'posta-di-finestra': guardScene('finestra', 'Posta di Finestra: рукоять у виска, остриё на противника', F.puntaHit, 'Укол из «окна»'),
  'posta-longa': guardScene('longa', 'Posta Longa: руки и остриё вытянуты вперёд', F.puntaHit, 'Остриё уже на линии — укол с шагом'),
  'tutta-porta-di-ferro': guardScene(
    'tuttaPorta',
    'Tutta Porta di Ferro: рукоять у правого бедра, клинок почти отвесно вниз',
    F.sottanoHit,
    'Удар снизу вверх по рукам',
    'arms'
  ),
  'mezza-porta-di-ferro': guardScene('mezzaPorta', 'Mezza Porta di Ferro: правая нога впереди, прямые руки внизу по центру', F.dentePunta, 'Сильный укол снизу вверх'),
  'dente-di-zenghiaro': {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('dente'), opp: oppIdle(), dur: 0.7, hold: 0.9, caption: 'Dente di Zenghiaro: правая нога впереди, руки у левого бедра' },
      { me: F.dentePunta, opp: oppIdle(), dur: 0.38, hold: 0.4, hit: 'me', caption: 'Укол снизу вверх в лицо, как бьёт кабан: передняя нога шагает вперёд…' },
      { me: inGuard('donnaRise', { leg: 'right', x: 0.5, torsoYaw: 10 }), opp: oppIdle(), dur: 0.35, hold: 0.05, caption: '…меч поднимается…' },
      { me: F.fendenteHit, opp: oppIdle(), dur: 0.32, hold: 0.8, hit: 'me', caption: '…и возвращается фенденте в голову' }
    ]
  },
  'posta-breve': guardScene('breve', 'Posta Breve: руки у пояса, остриё на противника', F.puntaHit, 'Короткий быстрый укол'),
  'coda-longa': guardScene('codaLonga', 'Coda Longa: меч сзади, остриё к земле', F.sottanoHit, 'Из «хвоста» — удар снизу по рукам', 'arms'),
  'posta-di-bicorno': guardScene('bicorno', 'Posta di Bicorno: кисти у подбородка, локти согнуты, остриё по центру', F.puntaHit, 'Укол прямо по линии'),
  'posta-frontale': guardScene('frontale', 'Posta Frontale (Corona): клинок вертикально перед лицом', F.fendenteHit, 'Из «короны» — удар сверху'),

  // ── Удары ──
  fendente: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('donna'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Posta di Donna — меч на плече' },
      { me: F.fendenteHit, opp: oppIdle(), dur: 0.36, hold: 0.25, hit: 'me', caption: 'Фенденте: удар сверху рассекает зубы…' },
      { me: F.fendenteEnd, opp: oppIdle(), dur: 0.32, hold: 0.8, caption: '…и проходит до колена, в Dente di Zenghiaro' }
    ]
  },
  sottano: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('tuttaPorta'), opp: oppIdle(), dur: 0.6, hold: 0.5, caption: 'Tutta Porta di Ferro' },
      { me: F.sottanoHit, opp: oppIdle(), dur: 0.36, hold: 0.25, hit: 'me', zone: 'arms', caption: 'Соттано: удар снизу, от колена, по рукам…' },
      { me: F.sottanoEnd, opp: F.armsKnocked, dur: 0.32, hold: 0.8, caption: '…тем же путём до лба — и меч остаётся в Posta Longa' }
    ]
  },
  mezzano: {
    distance: D,
    poster: 3,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('donna'), opp: oppIdle(), dur: 0.6, hold: 0.4, caption: 'Posta di Donna — меч на плече' },
      { me: F.mezzanoWind, opp: oppIdle(), dur: 0.3, hold: 0, caption: 'Клинок ложится горизонтально…' },
      { me: F.mezzanoHit, opp: oppIdle(), dur: 0.36, hold: 0.9, hit: 'me', zone: 'body', caption: 'Медзано справа: длинным лезвием поперёк, между коленом и головой' }
    ]
  },
  punta: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('pflug'), opp: oppIdle(), caption: 'Исходное положение' },
      { me: inGuard('breve'), opp: oppIdle(), dur: 0.5, hold: 0.4, caption: 'Posta Breve' },
      { me: F.puntaHit, opp: oppIdle(), dur: 0.3, hold: 0.9, hit: 'me', caption: 'Пунта: остриё по прямой в лицо' }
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
        caption: '…шаг с линии, руки низко, остриё высоко: его укол уходит, наш входит'
      }
    ]
  },
  'rompere-di-punta': {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('finestra'), opp: inGuard('breve'), hold: 0.5, caption: 'Ждём в Posta di Finestra' },
      { me: F.rompereRise, opp: F.oppThrust, dur: 0.4, hold: 0, caption: 'Противник колет — руки идут высоко…' },
      { me: F.rompere, opp: F.oppBeatenLow, dur: 0.3, hold: 0.3, bind: true, caption: '…шаг с линии, и удар сверху сбивает укол к земле…' },
      { me: F.rompereHit, opp: F.oppBeatenLow, dur: 0.32, hold: 0.9, hit: 'me', caption: '…и сразу обратно коротким лезвием — снизу под бороду' }
    ]
  },
  'colpo-di-villano': {
    distance: D,
    poster: 3,
    frames: [
      { me: F.villanoWait, opp: oppIdle(), hold: 0.4, caption: 'Узкая стойка, левая нога впереди' },
      { me: F.villanoWait, opp: F.villanoWind, dur: 0.5, hold: 0.1, caption: 'Крестьянин замахивается со всей силы…' },
      { me: F.villanoMeet, opp: F.villanoMid, dur: 0.32, hold: 0.15, bind: true, caption: '…левая с линии, правая наискось: клинок встречен серединой…' },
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
      { me: F.incrosaPetto, opp: F.oppIncrosa, dur: 0.32, hold: 0.9, hit: 'me', zone: 'body', caption: '…шаг с линии и укол в грудь' }
    ]
  },
  'colpo-di-pomo': {
    distance: D,
    poster: 2,
    frames: [
      { me: F.incrosa, opp: F.oppIncrosa, hold: 0.4, bind: true, caption: 'Клинки скрещены серединой' },
      { me: F.stretto, opp: F.oppStretto, dur: 0.45, hold: 0.3, bind: true, caption: 'Сходимся вплотную — начинается тесная игра' },
      { me: F.pomo, opp: F.oppPomoHit, dur: 0.4, hold: 0.9, caption: 'Шаг левой — и удар навершием в лицо, обеими руками' }
    ]
  }
}
