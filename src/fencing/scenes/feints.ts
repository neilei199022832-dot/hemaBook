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
      { me: FE.pullBack, opp: FE.oppCoverHigh, dur: 0.28, hold: 0.05, caption: 'Противник закрыл голову — удар отдёрнут, рукоять остаётся наверху…' },
      { me: FE.hitLow, opp: FE.oppCoverHigh, dur: 0.32, hold: 0.9, hit: 'me', zone: 'body', caption: '…и настоящий удар: Zwerchhau с шагом в нижнюю зону' }
    ]
  },

  doppelfehler: {
    distance: D,
    poster: 5,
    frames: [
      { me: inGuard('vomTagShoulder'), opp: oppIdle(), hold: 0.5, caption: 'Меч на правом плече, левая нога впереди' },
      { me: FE.windRight, opp: oppIdle(), dur: 0.3, hold: 0, caption: 'Рукоять перед головой, как для Zwerchhau справа' },
      { me: FE.showRight, opp: FE.oppCoverLeft, dur: 0.3, hold: 0.05, caption: 'Показ в левую сторону головы — противник закрывает её' },
      { me: FE.windLeft, opp: FE.oppCoverLeft, dur: 0.34, hold: 0, caption: 'Удар отдёрнут, меч проходит над головой…' },
      { me: FE.hitLeft, opp: FE.oppCoverRight, dur: 0.34, hold: 0.35, bind: true, caption: '…прыжок левой к его правой стороне и удар туда. Он успел закрыться?' },
      { me: FE.duplLeft, opp: FE.oppCoverTurned, dur: 0.36, hold: 0.9, hit: 'me', caption: 'Duplieren: короткое лезвие за его мечом — в лицо' }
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
