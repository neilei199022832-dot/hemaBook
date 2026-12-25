import type { Pose, Scene } from '../types'
import { inGuard, oppIdle, pose } from '../poses'

const D = 2.6

/** Сдвиг позы: всей стойки (dx), только передней (front) или задней (back) стопы */
function moveFeet(p: Pose, opts: { dx?: number; front?: number; back?: number; backZ?: number }): Pose {
  const dx = opts.dx ?? 0
  const leftFront = p.lf[0] >= p.rf[0]
  const f = opts.front ?? 0
  const b = opts.back ?? 0
  const bz = opts.backZ ?? 0
  const lf: [number, number] = [p.lf[0] + dx + (leftFront ? f : b), p.lf[1] + (leftFront ? 0 : bz)]
  const rf: [number, number] = [p.rf[0] + dx + (leftFront ? b : f), p.rf[1] + (leftFront ? bz : 0)]
  // Таз — над серединой между стопами
  const mid = (lf[0] + rf[0]) / 2
  const shift = mid - (p.lf[0] + p.rf[0]) / 2
  return {
    ...p,
    lf,
    rf,
    pelvis: [p.pelvis[0] + shift, p.pelvis[1], p.pelvis[2]],
    hilt: [p.hilt[0] + shift, p.hilt[1], p.hilt[2]]
  }
}

const base = inGuard('pflug')

export const footworkScenes: Record<string, Scene> = {
  passo: {
    distance: D,
    poster: 1,
    frames: [
      { me: base, opp: oppIdle(), hold: 0.6, caption: 'Левая нога впереди' },
      { me: inGuard('pflug', { leg: 'right', x: 0.36 }), opp: oppIdle(), dur: 0.5, hold: 0.5, caption: 'Задняя нога проходит вперёд — теперь впереди правая' },
      { me: inGuard('pflug', { x: 0.72 }), opp: oppIdle(), dur: 0.5, hold: 0.5, caption: 'Ещё шаг — снова впереди левая' },
      { me: inGuard('pflug', { leg: 'right', x: 0.36 }), opp: oppIdle(), dur: 0.55, hold: 0.4, caption: 'Шаг назад той же сменой ног' }
    ]
  },

  accrescere: {
    distance: D,
    poster: 1,
    frames: [
      { me: base, opp: oppIdle(), hold: 0.6, caption: 'Стойка, левая впереди' },
      { me: moveFeet(base, { front: 0.26 }), opp: oppIdle(), dur: 0.35, hold: 0.15, caption: 'Передняя нога шагает вперёд (accrescere)…' },
      { me: moveFeet(base, { dx: 0.26 }), opp: oppIdle(), dur: 0.3, hold: 0.5, caption: '…задняя подтягивается — стойка та же' },
      { me: moveFeet(moveFeet(base, { dx: 0.26 }), { back: -0.26 }), opp: oppIdle(), dur: 0.35, hold: 0.15, caption: 'Назад: сначала задняя нога (discrescere)…' },
      { me: base, opp: oppIdle(), dur: 0.3, hold: 0.5, caption: '…потом передняя' }
    ]
  },

  'step-offline': {
    distance: D,
    poster: 1,
    frames: [
      { me: base, opp: inGuard('vomTag'), hold: 0.6, caption: 'Противник готов бить по прямой' },
      {
        me: inGuard('pflug', { leg: 'right', x: 0.34, z: 0.3, torsoYaw: -24 }),
        opp: inGuard('vomTag'),
        dur: 0.45,
        hold: 0.7,
        caption: 'Шаг вперёд и вправо: вы уже не на линии его удара, а он — на линии вашего'
      },
      { me: base, opp: inGuard('vomTag'), dur: 0.5, hold: 0.3, caption: 'Возврат' },
      {
        me: inGuard('pflug', { x: 0.3, z: -0.28, torsoYaw: 20 }),
        opp: inGuard('vomTag'),
        dur: 0.45,
        hold: 0.7,
        caption: 'То же влево: передняя нога уходит с линии, задняя догоняет'
      }
    ]
  },

  'volta-stabile': {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard('donna'), opp: oppIdle(), hold: 0.6, caption: 'Posta di Donna: корпус отвёрнут вправо, вес на задней ноге' },
      { me: pose({ hilt: [0.52, 1.42, 0.04], pitch: 4, lean: 12, torsoYaw: -6 }), opp: oppIdle(), dur: 0.5, hold: 0.7, caption: 'Стопы на месте: поворот на подушечках, вес идёт вперёд — удар без шага' },
      { me: inGuard('donna'), opp: oppIdle(), dur: 0.55, hold: 0.6, caption: 'И обратно: сторона та же, ноги не сошли с места' }
    ]
  },

  'mezza-volta': {
    distance: D,
    poster: 2,
    frames: [
      { me: inGuard('donna'), opp: oppIdle(), hold: 0.6, caption: 'Posta di Donna, левая впереди' },
      { me: pose({ leg: 'right', x: 0.4, hilt: [0.56, 1.42, 0.02], pitch: -4, yaw: -8, lean: 12, torsoYaw: -8 }), opp: oppIdle(), dur: 0.45, hold: 0.15, caption: 'Полуповорот: шаг с переменой ноги вместе с ударом…' },
      { me: inGuard('dente', { leg: 'right', x: 0.4 }), opp: oppIdle(), dur: 0.3, hold: 0.7, caption: '…удар проходит в Dente di Zenghiaro, впереди правая' }
    ]
  },

  'tutta-volta': {
    distance: D,
    poster: 2,
    frames: [
      { me: base, opp: oppIdle(), hold: 0.6, caption: 'Левая нога впереди' },
      { me: moveFeet(base, { back: 0.12, backZ: -0.42 }), opp: oppIdle(), dur: 0.4, hold: 0.05, caption: 'Задняя нога идёт по дуге за передней…' },
      { me: inGuard('pflug', { leg: 'right', x: 0.1, z: -0.2, torsoYaw: 40 }), opp: oppIdle(), dur: 0.4, hold: 0.5, caption: '…полный поворот вокруг передней ноги — вы на новой линии' },
      { me: base, opp: oppIdle(), dur: 0.6, hold: 0.3, caption: 'Возврат' }
    ]
  }
}
