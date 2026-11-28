import type { Scene } from '../types'
import { millPhases, oppIdle } from '../poses'

const m = millPhases(0.05)
const T = 0.32

/** Мельница на месте: бесшовная восьмёрка, противник не может подойти */
export const muehleScenes: Record<string, Scene> = {
  muehle: {
    distance: 2.5,
    poster: 1,
    seamless: true,
    frames: [
      { me: m.upR, opp: oppIdle(), dur: T, hold: 0, caption: 'Меч над правым плечом' },
      { me: m.cutR, opp: oppIdle(), dur: T, hold: 0, caption: 'Удар справа сверху по диагонали' },
      { me: m.backL, opp: oppIdle(), dur: T, hold: 0, caption: 'Клинок уходит назад мимо левого бедра' },
      { me: m.upL, opp: oppIdle(), dur: T, hold: 0, caption: 'Поднимается над левым плечом' },
      { me: m.cutL, opp: oppIdle(), dur: T, hold: 0, caption: 'Удар слева сверху по диагонали' },
      { me: m.backR, opp: oppIdle(), dur: T, hold: 0, caption: 'Клинок уходит назад мимо правого бедра — и снова' }
    ]
  }
}
