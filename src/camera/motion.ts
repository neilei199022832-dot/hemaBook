import { P, type PoseFrame } from './analyze'
import { gripPoint, type Blade } from './blade'

/**
 * Что делают руки: положение рукояти относительно плеч и отдельные движения — «где были кисти,
 * когда стояли» → «где остановились». Опираемся только на точки картинки: 3D-координаты и углы
 * в локтях у модели при хвате двумя руками почти случайны, особенно когда человек стоит лицом к камере.
 * Все длины — в долях роста (плечи → лодыжки), поэтому расстояние до камеры не важно.
 */
export interface HandSample {
  t: number
  /** Рукоять выше плеч (+) или ниже (−) */
  up: number
  /** Рукоять в сторону от середины плеч: + вправо по картинке */
  dx: number
  /** То же вперёд, по направлению взгляда; имеет смысл при виде сбоку */
  fwd: number
  /** 1 — стоит лицом к камере, 0 — боком */
  front: number
  /** Длина рук на картинке, среднее. Лицом к камере вытянутые вперёд руки выглядят короткими */
  arm: number
  /** Правая кисть выше левой (+) или ниже (−) */
  tilt: number
  /**
   * Рукоять у правого плеча (+) или у левого (−), в долях роста. По картинке этого не понять:
   * лицом к камере правое плечо слева, спиной — справа. Поэтому считаем от плеч самого человека
   */
  side: number
  /** Можно ли верить side, 0…1: только когда плечи развёрнуты к камере, а не уходят вглубь */
  sure: number
  /** Рост в кадре: при шаге к камере растёт */
  size: number
  /** Клинок, если виден: 0 — вперёд, 90 — вверх, 180 — назад */
  blade: number | null
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
/** Числовые признаки, которые сглаживаем и усредняем */
export const FEATURES = ['up', 'dx', 'fwd', 'front', 'arm', 'tilt', 'side', 'sure', 'size'] as const

export const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? s[s.length >> 1] : 0
}

/** Ширина плеч в долях роста, когда человек стоит лицом к камере */
const SHOULDERS = 0.24

export function handSample(f: PoseFrame, blade: Blade | null): HandSample | null {
  const { img, aspect: a } = f
  if (img.length < 29) return null
  const p = (i: number): [number, number] => [img[i].x * a, img[i].y]
  const mid = (i: number, j: number): [number, number] => [
    (p(i)[0] + p(j)[0]) / 2,
    (p(i)[1] + p(j)[1]) / 2
  ]
  const sh = mid(P.lShoulder, P.rShoulder)
  const an = mid(P.lAnkle, P.rAnkle)
  const size = Math.hypot(sh[0] - an[0], sh[1] - an[1])
  if (size < 0.08) return null
  const g = gripPoint(img)
  const arm = (s: number, w: number) => Math.hypot(p(s)[0] - p(w)[0], p(s)[1] - p(w)[1]) / size
  // Куда человек повёрнут: по носу и по носкам ног — вполоборота нос почти посередине лица, а стопы уже смотрят вбок
  const toes = img.length > 32 ? mid(31, 32)[0] - mid(29, 30)[0] : 0
  const face = 2 * (p(P.nose)[0] - mid(P.lEar, P.rEar)[0]) + toes >= 0 ? 1 : -1
  const front = clamp01(Math.abs(p(P.lShoulder)[0] - p(P.rShoulder)[0]) / size / SHOULDERS)
  const dx = (g.x * a - sh[0]) / size
  const arms = (arm(P.lShoulder, P.lWrist) + arm(P.rShoulder, P.rWrist)) / 2
  // Левое плечо правее правого — человек стоит лицом к камере
  const facing = img[P.lShoulder].x >= img[P.rShoulder].x ? 1 : -1
  // Насколько линия плеч уходит вглубь, по 3D-точкам: вполоборота и боком сторону по картинке не определить
  const w = f.world
  const deep =
    w.length > 12
      ? (Math.atan2(
          Math.abs(w[P.lShoulder].z - w[P.rShoulder].z),
          Math.abs(w[P.lShoulder].x - w[P.rShoulder].x)
        ) *
          180) /
        Math.PI
      : 90
  // Руки длиннее тела — модель ещё не нашла человека и выдумывает точки
  if (arms > 0.6) return null
  return {
    t: f.t,
    up: (sh[1] - g.y) / size,
    dx,
    fwd: face * dx,
    front,
    arm: arms,
    tilt: (p(P.lWrist)[1] - p(P.rWrist)[1]) / size,
    side: -facing * dx,
    sure: clamp01((35 - deep) / 20),
    size,
    blade: blade && (face > 0 ? blade.angle : (540 - blade.angle) % 360)
  }
}

/** Сглаживание по времени, а не по числу кадров: на слабом телефоне кадров втрое меньше, и удар занимает 3–4 */
export function smoothSamples(xs: HandSample[], sigma = 0.035): HandSample[] {
  return xs.map((x) => {
    const near = xs.filter((y) => Math.abs(y.t - x.t) <= sigma * 2.5)
    const w = near.map((y) => Math.exp(-((y.t - x.t) ** 2) / (2 * sigma * sigma)))
    const total = w.reduce((s, v) => s + v, 0)
    const out = { ...x }
    for (const k of FEATURES) out[k] = near.reduce((s, y, i) => s + y[k] * w[i], 0) / total
    return out
  })
}

/** Изменение положения рук. Длина рук на картинке — это движение к камере и от неё: укол спереди виден только по ней */
const shift = (a: Still | HandSample, b: Still | HandSample) =>
  Math.hypot(b.up - a.up, b.dx - a.dx, (b.arm - a.arm) * 0.8)

/** Скорость рукояти относительно плеч, ростов в секунду: шаг и покачивание корпуса не мешают */
export function handSpeed(xs: HandSample[]): number[] {
  return xs.map((_, i) => {
    const [a, b] = [xs[Math.max(0, i - 1)], xs[Math.min(xs.length - 1, i + 1)]]
    return b.t > a.t ? shift(a, b) / (b.t - a.t) : 0
  })
}

/** Поза до или после движения: медианы за короткое окно */
export type Still = Omit<HandSample, 't'>

export function still(xs: HandSample[], blade = bladeOf(xs)): Still {
  const s = { blade } as Still
  for (const k of FEATURES) s[k] = median(xs.map((x) => x[k]))
  return s
}

/** Направление клинка по нескольким кадрам: в половине кадров его может быть не видно */
export function bladeOf(xs: HandSample[]): number | null {
  const seen = xs.map((x) => x.blade).filter((b): b is number => b !== null)
  if (!seen.length || seen.length < xs.length * 0.2) return null
  const near = (a: number) => seen.filter((b) => Math.abs(((a - b + 540) % 360) - 180) <= 20).length
  const best = seen.reduce((a, b) => (near(b) > near(a) ? b : a))
  return near(best) >= seen.length * 0.6 ? best : null
}

export interface Move {
  /** Индексы начала и конца в samples */
  from: number
  to: number
  before: Still
  after: Still
  /** Наибольшая скорость кистей, ростов в секунду */
  peak: number
}

/** Кисти движутся / кисти стоят */
const MOVING = 0.32
const STOPPED = 0.22

/** Делит запись на движения: от остановки до остановки или до смены направления */
export function findMoves(xs: HandSample[]): Move[] {
  const v = handSpeed(xs)
  const spans: [number, number][] = []
  for (let i = 0; i < xs.length; i++) {
    if (v[i] < MOVING) continue
    let a = i
    while (a > 0 && v[a - 1] > STOPPED) a--
    let b = i
    while (b < xs.length - 1 && v[b + 1] > STOPPED) b++
    // Замах и удар без остановки: скорость проваливается там, где меч меняет направление
    let start = a
    for (let k = a + 1; k < b; k++) {
      if (v[k] > v[k - 1] || v[k] > v[k + 1]) continue
      const left = Math.max(...v.slice(start, k + 1))
      const right = Math.max(...v.slice(k, b + 1))
      if (v[k] > 0.5 * Math.min(left, right)) continue
      spans.push([start, k])
      start = k
    }
    spans.push([start, b])
    i = b
  }
  return spans
    .map(([from, to]): Move => {
      const [t0, t1] = [xs[from].t, xs[to].t]
      const pre = xs.filter((x, i) => i <= from && x.t >= t0 - 0.2)
      const post = xs.filter((x, i) => i >= to && x.t <= t1 + 0.2)
      const blade = (a: number, b: number) => bladeOf(xs.filter((x) => x.t >= a && x.t <= b))
      return {
        from,
        to,
        before: { ...still(pre), blade: blade(t0 - 0.5, t0 + 0.02) },
        after: { ...still(post), blade: blade(t1 - 0.02, t1 + 0.4) },
        peak: Math.max(...v.slice(from, to + 1))
      }
    })
    .filter((m) => shift(m.before, m.after) > 0.05)
}
