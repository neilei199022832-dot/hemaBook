import type { GuardKey, StrikeKind } from './classify'
import { bladeOf, handSpeed, median, still, type HandSample, type Move, type Still } from './motion'

/**
 * Узнаём стойки и удары по положению рукояти (motion.ts) и направлению клинка (blade.ts).
 * Числа проверены на 3D-рыцаре учебника, снятом через настоящую модель MediaPipe
 * с разных сторон, на чистом и захламлённом фоне.
 */

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

/**
 * Клинок лежит поперёк кадра — значит, человек бьёт вдоль картинки, даже если плечи развёрнуты к камере.
 * Тогда смотрим на вынос рук вперёд, как при виде сбоку. Лицом к камере такой клинок не виден: он смотрит торцом.
 */
function across(s: Still): boolean {
  if (s.blade === null) return false
  const rad = (s.blade * Math.PI) / 180
  // Вперёд-вниз — это Alber вполоборота; назад-вниз чаще ошибка, поэтому там строже
  return Math.abs(Math.sin(rad)) < (Math.cos(rad) > 0 ? 0.8 : 0.65)
}

// ── Стойки ──────────────────────────────────────────────────────────

interface Proto {
  key: GuardKey
  up: number
  /** Рукоять в сторону от середины тела (вид спереди) и длина рук на картинке */
  side: number
  /** У какого плеча рукоять: 1 — у правого, −1 — у левого; не задано — всё равно */
  hand?: 1 | -1
  arm: number
  /** Рукоять вперёд от плеч (вид сбоку) */
  fwd: number
  /** Куда смотрит клинок сбоку: 0 — вперёд, 90 — вверх */
  blade: number
  tilt?: number
  /** Редкая стойка: при прочих равных верим более частой */
  rare?: number
}

/**
 * Стойка → как она выглядит. Vom Tag бывает над головой и у плеча.
 * Ochs, Pflug и Nebenhut бывают справа и слева. Левая — не зеркало правой: правая кисть
 * по-прежнему у крестовины, руки скрещены, поэтому рукоять дальше от середины и руки длиннее.
 * Без стороны тела левый Pflug спереди не отличить от правого Nebenhut. Сторону сверяем и с зеркалом:
 * у левши всё наоборот, а левый Ochs правши спереди всё равно похож на Zornhut
 */
const PROTOS: Proto[] = [
  { key: 'vomTag', up: 0.16, side: 0.06, arm: 0.2, fwd: 0.12, blade: 100 },
  { key: 'vomTag', up: 0.01, side: 0.16, arm: 0.17, fwd: 0.12, blade: 100 },
  { key: 'ochs', up: 0.08, side: 0.08, hand: 1, arm: 0.12, fwd: 0.1, blade: -8 },
  { key: 'ochs', up: 0.11, side: 0.2, hand: -1, arm: 0.23, fwd: 0.19, blade: -8, rare: 1 },
  { key: 'zornhut', up: 0.11, side: 0.15, arm: 0.2, fwd: 0.08, blade: 205, rare: 2 },
  { key: 'langort', up: -0.06, side: 0.01, arm: 0.1, fwd: 0.22, blade: -4 },
  { key: 'pflug', up: -0.2, side: 0.12, hand: 1, arm: 0.24, fwd: 0.06, blade: 25, tilt: -0.04 },
  { key: 'pflug', up: -0.28, side: 0.15, hand: -1, arm: 0.3, fwd: 0.14, blade: 25, tilt: 0.06 },
  { key: 'alber', up: -0.3, side: 0.04, arm: 0.31, fwd: 0.15, blade: -45 },
  {
    key: 'nebenhut',
    up: -0.22,
    side: 0.16,
    hand: 1,
    arm: 0.26,
    fwd: 0.04,
    blade: 210,
    tilt: 0.06,
    rare: 0.7
  },
  {
    key: 'nebenhut',
    up: -0.2,
    side: 0.07,
    hand: -1,
    arm: 0.22,
    fwd: 0.06,
    blade: 215,
    tilt: 0.1,
    rare: 1.2
  }
]

/** Насколько поза непохожа на образец; 0 — совпала, до 4 — похожа, больше 9 — точно другая */
function mismatch(p: Proto, s: Still): number {
  const sq = (d: number, tol: number) => (d / tol) ** 2
  const body = sq(s.up - p.up, 0.065)
  // Сторону тела проверяем, только когда плечи развёрнуты к камере; иначе — лишь насколько рукоять в стороне
  const aside = sq(Math.abs(s.dx) - p.side, 0.06)
  const lateralSide =
    p.hand === undefined
      ? aside
      : (1 - s.sure) * aside + s.sure * sq(p.hand * s.side - p.side, 0.06)
  const frontal =
    lateralSide + sq(s.arm - p.arm, 0.07) + (p.tilt === undefined ? 0 : sq(s.tilt - p.tilt, 0.08))
  const lateral = sq(s.fwd - p.fwd, 0.08)
  const front = across(s) ? 0 : s.front
  // Плечи развёрнуты к камере, а меч чуть вбок: вытянутые руки уходят в сторону взгляда, а не к середине
  const straight = p.key === 'langort' && s.fwd > 0.1 ? Math.min(frontal, lateral) : frontal
  let cost = (p.rare ?? 0) + body + front * straight + (1 - front) * lateral
  const up = p.blade > 60 && p.blade < 130
  if (s.blade !== null) {
    // Спереди клинок виден, только если поднят или опущен: в камеру он смотрит торцом
    if (front > 0.6) {
      const pointsUp = apart(s.blade, 90) < 40
      if (pointsUp) cost += up ? -1.5 : 7
      // Вниз — ненадёжно: за клинок легко принять просвет между ногами
      else cost += up ? 3 : 0
    } else cost += Math.min(8, sq(apart(s.blade, p.blade), 40)) - 1
  } else if (up) {
    // Поднятый клинок обычно видно. Не видно — скорее всего, он смотрит вперёд или назад
    cost += 2
  }
  return cost
}

export interface GuardRead {
  /** Похожесть на каждую стойку: чем меньше, тем ближе */
  cost: Record<GuardKey, number>
  /** Самая похожая, если сходство ясное; null — между стойками */
  best: GuardKey | null
}

/** Кисти должны почти остановиться: на пути из одной стойки в другую стойки нет */
const STILL_SPEED = 0.3
const STILL_TIME = 0.3

/**
 * Стойка по последним кадрам. null — руки ещё движутся или кадров мало:
 * меч, который переносят из Vom Tag в Pflug, по дороге ни на что «не похож».
 */
export function readStance(xs: HandSample[]): GuardRead | null {
  const last = xs[xs.length - 1]
  if (!last) return null
  const near = xs.filter((x) => last.t - x.t <= STILL_TIME)
  if (near.length < 3 || last.t - near[0].t < STILL_TIME * 0.6) return null
  if (median(handSpeed(near)) > STILL_SPEED) return null
  const span = (k: 'up' | 'dx') =>
    Math.max(...near.map((x) => x[k])) - Math.min(...near.map((x) => x[k]))
  if (Math.hypot(span('up'), span('dx')) > 0.1) return null
  const s = still(near, bladeOf(xs.filter((x) => last.t - x.t <= 0.6)))
  // Левша — зеркало правши: у него та же стойка, но у другого плеча
  const flipped: Still = { ...s, side: -s.side, tilt: -s.tilt }
  const cost = {} as Record<GuardKey, number>
  for (const p of PROTOS)
    cost[p.key] = Math.min(cost[p.key] ?? Infinity, mismatch(p, s), mismatch(p, flipped))
  const [a, b] = (Object.keys(cost) as GuardKey[]).sort((x, y) => cost[x] - cost[y])
  return { cost, best: cost[a] < 6 && cost[b] - cost[a] > 0.8 ? a : null }
}

/** Засчитать ли стойку, которую просили: похожа сама и не заметно хуже самой похожей */
export const stanceFits = (r: GuardRead, want: GuardKey) =>
  r.cost[want] < 7 && r.cost[want] - Math.min(...Object.values(r.cost)) < 2.5

/** Точно ли это другая стойка — только тогда поправляем */
export const stanceWrong = (r: GuardRead, want: GuardKey) =>
  !!r.best && r.best !== want && r.cost[want] - r.cost[r.best] > 4

// ── Удары ───────────────────────────────────────────────────────────

export interface Strike {
  /** Самый вероятный вид */
  kind: StrikeKind
  /** Все виды, с которыми движение совместимо: укол и удар снизу спереди бывают неотличимы */
  fits: StrikeKind[]
  move: Move
}

/**
 * Руки закончили впереди тела, 0…1. Сбоку — далеко перед плечами. Спереди вынос виден только по тому,
 * что руки на картинке укоротились, а насколько кисти у середины тела, зависит от поворота человека.
 */
const inFront = (s: Still, side: boolean) => {
  const frontal = clamp01((0.37 - s.arm) / 0.06)
  const lateral = clamp01((s.fwd - 0.07) / 0.06)
  return side ? Math.max(s.front * frontal, lateral) : s.front * frontal + (1 - s.front) * lateral
}

/** Вид движения: откуда и куда пришли кисти. null — не удар: замах, возврат или смена стойки */
export function readStrike(m: Move): Strike | null {
  const { before: a, after: b } = m
  const side = across(a) || across(b)
  const rise = b.up - a.up
  const pointsUp = (s: Still) => s.blade !== null && apart(s.blade, 90) < 45
  // Закончил остриём вверх — это замах в Vom Tag, а не удар
  // (совсем короткие руки — они вытянуты прямо в камеру, и клинок торцом лишь кажется поднятым)
  if (pointsUp(b) && b.up > -0.1 && b.arm > 0.06) return null
  if (inFront(b, side) < 0.5) return null
  // Снизу сразу выше плеч — тоже замах, даже если клинок не разглядели
  if (rise > 0.2 && b.up > 0.08 && b.arm > 0.14 && !across(b)) return null
  // Вынос вперёд: спереди руки на картинке укорачиваются, а кисти сходят с места вбок; сбоку уходят от плеч
  const toCamera = a.arm - b.arm + 0.5 * Math.abs(a.dx - b.dx)
  const aside = b.fwd - a.fwd
  const out = side
    ? Math.max(a.front * toCamera, aside)
    : a.front * toCamera + (1 - a.front) * aside
  const falling = (s: Still) => s.blade !== null && !pointsUp(s)
  const fits: StrikeKind[] = []
  // Сверху: кисти были у плеча или выше (в Langort они тоже высоко, но клинок не поднят) и быстро опустились
  const pointsAhead = across(a) && apart(a.blade!, 0) < 60
  const cocked = !pointsAhead && (pointsUp(a) ? a.up > -0.1 : a.up > 0.04)
  if (cocked && rise <= -0.07 && b.up < 0.05 && m.peak >= 0.8) fits.push('above')
  // Сверху от плеча в Langort: кисти почти не опускаются, зато уходят вперёд, а клинок падает
  else if (
    a.up > -0.06 &&
    a.up < 0.08 &&
    rise <= 0.04 &&
    rise > -0.1 &&
    !falling(a) &&
    out > 0.07 &&
    m.peak >= 0.8
  )
    fits.push('above')
  // Поперечный: начали с поднятым клинком, закончили у головы
  if (cocked && b.up > 0 && rise > -0.16 && (pointsUp(a) || rise > 0.03) && m.peak >= 0.45)
    fits.push('zwerch')
  // Укол: вперёд без большого спуска; клинок до этого не был поднят. Если видно, что остриё и так
  // смотрело вперёд, кисти могут и опуститься: укол из Ochs идёт сверху
  if (
    !pointsUp(a) &&
    rise > (pointsAhead ? -0.16 : -0.08) &&
    b.up > -0.26 &&
    b.up < 0.2 &&
    out > 0.03 &&
    (side || a.front < 0.6 || b.arm < a.arm + 0.005)
  )
    fits.push('thrust')
  // Снизу: кисти были у бедра и поднялись вперёд
  if (a.up < -0.13 && rise > 0.02 && b.up < 0.12 && out > 0 && !pointsUp(a)) fits.push('below')
  if (!fits.length) return null
  let kind = fits[0]
  if (fits.includes('thrust') && fits.includes('below')) {
    const back = a.blade !== null && Math.sin((a.blade * Math.PI) / 180) < -0.5
    kind = back || a.up < -0.24 ? 'below' : 'thrust'
  }
  return { kind, fits, move: m }
}
