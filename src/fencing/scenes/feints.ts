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
      { me: FE.hitLow, opp: FE.oppCoverHigh, dur: 0.3, hold: 0.9, hit: 'me', caption: '…и настоящий удар с шагом в нижнюю зону' }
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
      { me: FE.windRightAgain, opp: FE.oppCoverRight, dur: 0.25, hold: 0, caption: 'Клинок снова уходит направо…' },
      { me: FE.hitRight, opp: FE.oppCoverRight, dur: 0.3, hold: 0.9, hit: 'me', caption: '…и удар туда, откуда он только что ушёл' }
    ]
  },

  'punta-falsa': {
    distance: D,
    poster: 4,
    frames: [
      { me: inGuard('donna'), opp: oppIdle(), hold: 0.6, caption: 'Posta di Donna: меч на правом плече' },
      { me: FE.swingMezzano, opp: oppIdle(), dur: 0.35, hold: 0, caption: 'Показ: сильный средний удар справа в голову' },
      { me: FE.showMezzano, opp: FE.oppCoverMezzano, dur: 0.32, hold: 0.1, bind: true, caption: 'Противник закрылся — клинок лишь слегка бьёт по его мечу' },
      { me: FE.halfTurn, opp: FE.oppCoverMezzano, dur: 0.5, hold: 0.1, caption: 'Клинок уходит на другую сторону, левая рука берёт его посередине…' },
      { me: FE.halfThrust, opp: FE.oppCoverMezzano, dur: 0.35, hold: 1, hit: 'me', caption: '…и укол полумечом в горло' }
    ]
  }
}
