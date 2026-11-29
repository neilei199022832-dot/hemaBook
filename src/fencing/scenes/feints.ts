import type { Scene } from '../types'
import { inGuard, oppIdle } from '../poses'
import { FE } from '../feintPoses'

const D = 2.3

/** Финты: показать удар туда, где противник закроется, и попасть туда, где он открылся */
export const feintScenes: Record<string, Scene> = {
  fehler: {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTag'), opp: oppIdle(), hold: 0.6, caption: 'Vom Tag на дистанции' },
      { me: FE.showHigh, opp: FE.oppCoverHigh, dur: 0.35, hold: 0.1, caption: 'Показ: удар сверху в голову — без шага, вес сзади' },
      { me: FE.dropLow, opp: FE.oppCoverHigh, dur: 0.28, hold: 0.05, caption: 'Противник закрыл голову — клинок уходит вниз…' },
      { me: FE.hitLow, opp: FE.oppCoverHigh, dur: 0.3, hold: 0.9, hit: 'me', caption: '…и настоящий удар с шагом в нижнее отверстие' }
    ]
  },

  doppelfehler: {
    distance: D,
    poster: 3,
    frames: [
      { me: inGuard('vomTag'), opp: oppIdle(), hold: 0.5, caption: 'Vom Tag на дистанции' },
      { me: FE.windRight, opp: oppIdle(), dur: 0.3, hold: 0, caption: 'Руки над головой, как для Zwerchhau справа' },
      { me: FE.showRight, opp: FE.oppCoverLeft, dur: 0.28, hold: 0.05, caption: 'Первый показ справа — противник закрывает эту сторону' },
      { me: FE.windLeft, opp: FE.oppCoverRight, dur: 0.3, hold: 0.05, caption: 'Второй показ слева — он переносит защиту' },
      { me: FE.windRight, opp: FE.oppCoverRight, dur: 0.25, hold: 0, caption: 'Клинок снова уходит направо…' },
      { me: FE.hitRight, opp: FE.oppCoverRight, dur: 0.3, hold: 0.9, hit: 'me', caption: '…и удар туда, откуда он только что ушёл' }
    ]
  },

  'fehler-tempo': {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('vomTag'), opp: oppIdle(), hold: 0.6, caption: 'Vom Tag на дистанции' },
      { me: FE.showHigh, opp: FE.oppCoverHigh, dur: 0.35, hold: 0.45, caption: 'Удар начат и остановлен — противник закрылся раньше времени' },
      { me: FE.showHigh, opp: FE.oppWindUp, dur: 0.4, hold: 0.05, caption: 'Удара нет — он открывается и сам замахивается…' },
      { me: FE.hitHigh, opp: FE.oppWindUp, dur: 0.3, hold: 0.9, hit: 'me', caption: '…и тот же удар доводится в ту же голову' }
    ]
  },

  'punta-falsa': {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('breve'), opp: oppIdle(), hold: 0.6, caption: 'Posta Breve, остриё на противнике' },
      { me: FE.showThrust, opp: FE.oppBeat, dur: 0.32, hold: 0.1, bind: true, caption: 'Показ укола — противник сбивает остриё' },
      { me: FE.turnOver, opp: FE.oppBeat, dur: 0.32, hold: 0.05, caption: 'Клинок не спорит с его защитой, а уходит вверх на другую сторону…' },
      { me: FE.hitOtherSide, opp: FE.oppBeat, dur: 0.3, hold: 0.9, hit: 'me', caption: '…и удар сверху с другой стороны' }
    ]
  }
}
