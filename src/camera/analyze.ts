/**
 * Разбор позы с камеры. На входе — точки тела MediaPipe Pose Landmarker
 * (33 точки: в координатах кадра и «мировые» в метрах с началом в тазу).
 * Здесь только геометрия, без камеры и браузера — её можно проверять на синтетике.
 */

export interface Lm {
  x: number
  y: number
  z: number
  visibility?: number
}

export interface PoseFrame {
  /** Время, секунды */
  t: number
  /** Точки в долях кадра (x — ширина, y — высота) */
  img: Lm[]
  /** Точки в метрах, начало — середина таза */
  world: Lm[]
  /** Ширина кадра / высота кадра */
  aspect: number
}

/** Номера точек MediaPipe Pose */
export const P = {
  nose: 0,
  lEar: 7,
  rEar: 8,
  lShoulder: 11,
  rShoulder: 12,
  lElbow: 13,
  rElbow: 14,
  lWrist: 15,
  rWrist: 16,
  lHip: 23,
  rHip: 24,
  lKnee: 25,
  rKnee: 26,
  lAnkle: 27,
  rAnkle: 28
} as const

/** Кости для рисования скелета */
export const BONES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 31], [28, 32], [27, 29], [28, 30]
]

type V = [number, number, number]
const v = (l: Lm): V => [l.x, l.y, l.z]
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mid = (a: V, b: V): V => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
const len = (a: V) => Math.hypot(a[0], a[1], a[2])
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const DEG = 180 / Math.PI

/** Угол в суставе b между отрезками b→a и b→c, градусы */
export function jointAngle(a: Lm, b: Lm, c: Lm): number {
  const u = sub(v(a), v(b))
  const w = sub(v(c), v(b))
  const d = len(u) * len(w)
  return d ? Math.acos(Math.max(-1, Math.min(1, dot(u, w) / d))) * DEG : 0
}

/** Точка кадра в «квадратных» единицах: x умножен на соотношение сторон */
const sq = (l: Lm, aspect: number): [number, number] => [l.x * aspect, l.y]

export interface FrameMetrics {
  t: number
  /** Угол в локтях: при съёмке сбоку — по картинке (точнее), иначе — по 3D-точкам */
  elbowL: number
  elbowR: number
  /** Видимость рук 0…1 (дальняя рука при съёмке сбоку часто закрыта) */
  visL: number
  visR: number
  /** Камера смотрит сбоку: плечи почти совпадают по горизонтали */
  side: boolean
  /** Наклон корпуса от вертикали, градусы */
  lean: number
  /** Вытянутость рук: расстояние плечи → кисти / длина руки (1 — прямая рука) */
  reach: number
  /**
   * Вынос кистей вперёд от плеч по направлению взгляда, в длинах руки (по 3D-точкам,
   * поэтому не зависит от того, где стоит камера). В Vom Tag ≈0,1, в Pflug ≈0,4,
   * в конце укола или удара ≈0,8–0,9; позади корпуса — отрицательный.
   * В отличие от reach, растёт и при уколе из Pflug: там кисти уже далеко от плеч, но внизу.
   */
  ext: number
  /** Кисти (середина между запястьями) в кадре, «квадратные» единицы */
  hands: [number, number]
  /** Рост в кадре (плечи → лодыжки) в тех же единицах — масштаб для скоростей и шага */
  scale: number
  /** Кисти относительно тела, в единицах роста: */
  /** выше плеч (+) или ниже (−) */
  up: number
  /** выше носа (+) или ниже (−) */
  headUp: number
  /** впереди плеч (+) или позади (−), по направлению взгляда */
  fwd: number
  /** выше середины таза (+) или ниже (−) */
  hipUp: number
  /**
   * Направление рукояти по кистям, градусы: от левой кисти (у навершия) к правой (у крестовины)
   * для правши. 0 — вперёд, 90 — вверх, −90 — вниз. Меча камера не видит, но обе руки
   * держат рукоять, и линия между ними идёт вдоль клинка.
   */
  blade: number
  /** Расстояние между кистями в единицах роста: если кисти слились, направление ненадёжно */
  handsGap: number
  /** Таз по горизонтали в кадре — для шага (делить на scale) */
  hipX: number
  /** Ширина стойки в единицах роста */
  stance: number
  /** Какая стопа дальше вправо по кадру: для смены ноги */
  leftFootRight: boolean
}

const vis = (...ls: Lm[]) => Math.min(...ls.map((l) => l.visibility ?? 1))

/** Угол в суставе по точкам кадра (с учётом соотношения сторон) */
function angle2d(a: Lm, b: Lm, c: Lm, aspect: number): number {
  const u = [(a.x - b.x) * aspect, a.y - b.y]
  const w = [(c.x - b.x) * aspect, c.y - b.y]
  const d = Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1])
  return d ? Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / d))) * DEG : 0
}

const avg2 = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]

export function frameMetrics(f: PoseFrame): FrameMetrics | null {
  const w = f.world
  const im = f.img
  if (w.length < 29 || im.length < 29) return null
  const a = f.aspect

  const shoulders = mid(v(w[P.lShoulder]), v(w[P.rShoulder]))
  const hips = mid(v(w[P.lHip]), v(w[P.rHip]))
  const torso = sub(shoulders, hips)
  const lean = Math.acos(Math.min(1, Math.abs(torso[1]) / (len(torso) || 1))) * DEG

  const wrists = mid(v(w[P.lWrist]), v(w[P.rWrist]))
  const arm =
    (len(sub(v(w[P.lShoulder]), v(w[P.lElbow]))) +
      len(sub(v(w[P.lElbow]), v(w[P.lWrist]))) +
      len(sub(v(w[P.rShoulder]), v(w[P.rElbow]))) +
      len(sub(v(w[P.rElbow]), v(w[P.rWrist])))) /
    2
  const reach = arm ? len(sub(wrists, shoulders)) / arm : 0

  // Тело в кадре: рост — от середины плеч до середины лодыжек
  const S = avg2(sq(im[P.lShoulder], a), sq(im[P.rShoulder], a))
  const A = avg2(sq(im[P.lAnkle], a), sq(im[P.rAnkle], a))
  const Hp = avg2(sq(im[P.lHip], a), sq(im[P.rHip], a))
  const W = avg2(sq(im[P.lWrist], a), sq(im[P.rWrist], a))
  const N = sq(im[P.nose], a)
  const L = sq(im[P.lWrist], a)
  const R = sq(im[P.rWrist], a)
  const H = Math.hypot(S[0] - A[0], S[1] - A[1]) || 1
  // Куда смотрит человек: нос впереди ушей
  const ears = avg2(sq(im[P.lEar], a), sq(im[P.rEar], a))
  const facing = N[0] - ears[0] >= 0 ? 1 : -1
  // Вперёд в 3D: от середины ушей к носу по горизонтали (оси мировых точек — как у кадра, y вниз).
  // Если голова повёрнута так, что направление не понять, — вдоль кадра, как по картинке
  const earsW = mid(v(w[P.lEar]), v(w[P.rEar]))
  let fx = w[P.nose].x - earsW[0]
  let fz = w[P.nose].z - earsW[2]
  const fl = Math.hypot(fx, fz)
  if (fl < 0.02) {
    fx = facing
    fz = 0
  } else {
    fx /= fl
    fz /= fl
  }
  const toHands = sub(wrists, shoulders)
  const ext = arm ? (toHands[0] * fx + toHands[2] * fz) / arm : 0

  // Сбоку плечи почти накладываются: тогда угол по картинке точнее, чем 3D-оценка модели
  const torsoLen = Math.hypot(S[0] - Hp[0], S[1] - Hp[1]) || 1
  const side = Math.abs(sq(im[P.lShoulder], a)[0] - sq(im[P.rShoulder], a)[0]) < torsoLen * 0.45
  const elbow = (sh: number, el: number, wr: number) =>
    side ? angle2d(im[sh], im[el], im[wr], a) : jointAngle(w[sh], w[el], w[wr])

  return {
    t: f.t,
    elbowL: elbow(P.lShoulder, P.lElbow, P.lWrist),
    elbowR: elbow(P.rShoulder, P.rElbow, P.rWrist),
    visL: vis(im[P.lShoulder], im[P.lElbow], im[P.lWrist]),
    visR: vis(im[P.rShoulder], im[P.rElbow], im[P.rWrist]),
    side,
    lean,
    reach,
    ext,
    hands: [W[0], W[1]],
    scale: H,
    up: (S[1] - W[1]) / H,
    headUp: (N[1] - W[1]) / H,
    fwd: (facing * (W[0] - S[0])) / H,
    hipUp: (Hp[1] - W[1]) / H,
    blade: Math.atan2(-(R[1] - L[1]), facing * (R[0] - L[0])) * DEG,
    handsGap: Math.hypot(R[0] - L[0], R[1] - L[1]) / H,
    hipX: Hp[0],
    stance: Math.abs(sq(im[P.lAnkle], a)[0] - sq(im[P.rAnkle], a)[0]) / H,
    leftFootRight: im[P.lAnkle].x > im[P.rAnkle].x
  }
}

export type Status = 'good' | 'warn' | 'bad' | 'unknown'

export interface Check {
  id: 'type' | 'elbows' | 'reach' | 'step' | 'timing' | 'lean'
  title: string
  value: string
  status: Status
  text: string
}

export interface StrikeAnalysis {
  found: boolean
  /** Почему удар не найден */
  reason?: string
  /** Индекс кадра удара в metrics */
  hit: number
  /** Начало движения к удару (индекс в metrics) */
  onset: number
  metrics: FrameMetrics[]
  checks: Check[]
}

/**
 * Наименьшая пиковая скорость кистей для удара, ростов в секунду (по сглаженным кадрам).
 * Укол короче удара: кисти проходят ~0,4 м, а не дугу в метр, поэтому порог невысокий.
 */
export const STRIKE_SPEED = 0.85
/** Насколько далеко вперёд должны уйти кисти в момент удара, в длинах руки */
export const STRIKE_EXT = 0.55

/** Скользящее среднее по 3 кадрам */
const smooth = (xs: number[]) => xs.map((_, i) => (xs[Math.max(0, i - 1)] + xs[i] + xs[Math.min(xs.length - 1, i + 1)]) / 3)
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}

/**
 * Разбор записи одного удара.
 * Момент удара — наибольшая вытянутость рук рядом с пиком скорости кистей.
 */
/** Сглаживание точек по трём соседним кадрам: модель слегка «дрожит» от кадра к кадру */
export function smoothFrames(frames: PoseFrame[]): PoseFrame[] {
  const avg = (ls: Lm[][], k: number): Lm => {
    const n = ls.length
    return {
      x: ls.reduce((s, l) => s + l[k].x, 0) / n,
      y: ls.reduce((s, l) => s + l[k].y, 0) / n,
      z: ls.reduce((s, l) => s + l[k].z, 0) / n,
      visibility: Math.min(...ls.map((l) => l[k].visibility ?? 1))
    }
  }
  return frames.map((f, i) => {
    const near = frames.slice(Math.max(0, i - 1), i + 2)
    return {
      ...f,
      img: f.img.map((_, k) => avg(near.map((n) => n.img), k)),
      world: f.world.map((_, k) => avg(near.map((n) => n.world), k))
    }
  })
}

export function analyzeStrike(frames: PoseFrame[]): StrikeAnalysis {
  const metrics = smoothFrames(frames)
    .map(frameMetrics)
    .filter((m): m is FrameMetrics => !!m)
  const none = (reason: string): StrikeAnalysis => ({ found: false, reason, hit: -1, onset: -1, metrics, checks: [] })
  if (metrics.length < 10) return none('Камера почти не видела вас целиком. Встаньте так, чтобы в кадре были голова и стопы.')

  // Один масштаб на всю запись: если делить каждый кадр на свой рост, координаты «дрожат»
  const scale = median(metrics.map((m) => m.scale)) || 1
  // Скорость кистей, роста в секунду
  const speed = smooth(
    metrics.map((m, i) => {
      if (!i) return 0
      const p = metrics[i - 1]
      const dt = m.t - p.t || 1 / 30
      return Math.hypot(m.hands[0] - p.hands[0], m.hands[1] - p.hands[1]) / dt / scale
    })
  )
  let peak = 0
  speed.forEach((s, i) => (s > speed[peak] ? (peak = i) : 0))
  if (speed[peak] < STRIKE_SPEED) return none('Не нашёл удара: руки двигались слишком медленно. Ударьте в полную силу.')

  // Удар и укол посылают кисти вперёд от плеч. Момент удара — самый дальний вынос,
  // к которому кисти быстро пришли из позиции ближе к телу.
  // Смотрим именно вынос вперёд, а не расстояние от плеч: в Pflug кисти у пояса уже далеко
  // от плеч, и при уколе из него это расстояние почти не меняется.
  // Смена стойки (Vom Tag → Pflug, Ochs → Pflug) кисти вперёд не выносит — её не считаем.
  const ext = smooth(metrics.map((m) => m.ext))
  const rise = (i: number) => {
    let low = ext[i]
    for (let k = i; k >= 0 && metrics[i].t - metrics[k].t <= 0.7; k--) low = Math.min(low, ext[k])
    return ext[i] - low
  }
  let best = -1
  metrics.forEach((_, i) => {
    if (ext[i] >= STRIKE_EXT && rise(i) >= 0.22 && (best < 0 || ext[i] > ext[best])) best = i
  })
  if (best < 0)
    return none('Не нашёл удара: кисти не ушли вперёд. Начните из стойки и ударьте или уколите до конца, на прямых руках.')
  // Момент удара — первый кадр после начала выноса, где вынос почти максимален: руки «дошли».
  // Максимум из-за дрожания точек может оказаться в любом месте фиксации, поэтому идём
  // не назад от него, а вперёд от нижней точки перед выносом
  let lo = best
  for (let k = best; k >= 0 && metrics[best].t - metrics[k].t <= 0.7; k--) if (ext[k] < ext[lo]) lo = k
  let hit = best
  for (let i = lo; i <= best; i++) {
    if (ext[i] >= ext[best] - 0.04) {
      hit = i
      break
    }
  }
  peak = metrics.reduce((pk, m, i) => (m.t <= metrics[hit].t && speed[i] > speed[pk] ? i : pk), 0)
  // Начало движения: идём назад от удара, пока руки двигались
  let onset = hit
  const moving = Math.max(0.3, speed[peak] * 0.2)
  // кисти в момент удара уже почти стоят — сначала доходим до движения…
  while (onset > 0 && speed[onset] <= moving && metrics[hit].t - metrics[onset].t < 0.25) onset--
  // …и дальше назад, пока оно продолжается
  while (onset > 0 && speed[onset - 1] > moving) onset--
  const around = metrics.slice(Math.max(0, hit - 1), hit + 2)
  const avg = (f: (m: FrameMetrics) => number) => around.reduce((s, m) => s + f(m), 0) / around.length
  const at = metrics[hit]

  const checks: Check[] = []

  // Локти: учитываем только хорошо видимые руки
  const arms: { side: string; angle: number }[] = []
  if (avg((m) => m.visL) > 0.5) arms.push({ side: 'левый', angle: avg((m) => m.elbowL) })
  if (avg((m) => m.visR) > 0.5) arms.push({ side: 'правый', angle: avg((m) => m.elbowR) })
  if (!arms.length) {
    checks.push({ id: 'elbows', title: 'Локти', value: '—', status: 'unknown', text: 'Руки плохо видны. Встаньте боком к камере и включите свет.' })
  } else {
    // Оценка по ведущей (более прямой) руке: рука на навершии в конце удара может быть чуть согнута
    const lead = arms.reduce((a, b) => (a.angle > b.angle ? a : b))
    const status: Status = lead.angle >= 155 ? 'good' : lead.angle >= 140 ? 'warn' : 'bad'
    const other = arms.find((x) => x !== lead)
    const note =
      other && lead.angle - other.angle > 45
        ? ` Вторая рука согнута заметно сильнее (${Math.round(other.angle)}°) — проверьте, что она не тянет навершие к себе.`
        : ''
    checks.push({
      id: 'elbows',
      title: 'Локти в момент удара',
      value: arms.map((x) => `${x.side} ${Math.round(x.angle)}°`).join(', '),
      status,
      text:
        (status === 'good'
          ? 'Руки выпрямлены — удар достаёт на всю длину.'
          : status === 'warn'
            ? 'Почти прямые. Дотяните руки в конце удара — это несколько сантиметров досягаемости.'
            : 'Локти согнуты: удар не доходит до противника. Выпрямляйте руки к моменту касания.') + note
    })
  }

  const reachStatus: Status = at.reach >= 0.84 ? 'good' : at.reach >= 0.74 ? 'warn' : 'bad'
  checks.push({
    id: 'reach',
    title: 'Вытянутость рук',
    value: `${Math.round(at.reach * 100)}%`,
    status: reachStatus,
    text:
      reachStatus === 'good'
        ? 'Кисти ушли далеко от плеч.'
        : 'Кисти остались близко к корпусу — меч не посылается вперёд.'
  })

  // Шаг: насколько сместился таз и поменялись ли ноги
  const before = metrics.filter((m) => m.t < metrics[peak].t - 0.25)
  const base = before.length ? before : metrics.slice(0, 3)
  const hip0 = median(base.map((m) => m.hipX))
  const endIdx = metrics.findIndex((m) => m.t > at.t + 0.3)
  const end = metrics[endIdx === -1 ? metrics.length - 1 : endIdx]
  const shift = Math.abs(end.hipX - hip0) / scale
  const swapped = base[0].leftFootRight !== end.leftFootRight && end.stance > 0.12
  const stepped = shift > 0.1
  checks.push({
    id: 'step',
    title: 'Шаг',
    value: stepped ? `${Math.round(shift * 100)}% роста${swapped ? ', с переменой ноги' : ''}` : 'нет',
    status: stepped ? 'good' : 'warn',
    text: stepped
      ? swapped
        ? 'Шаг с переменой ноги, как в трактатах.'
        : 'Шаг без смены ноги — приставной.'
      : 'Удар с места. Для удара на дистанции нужен шаг — иначе не достанете.'
  })

  // Совпали ли удар и конец шага
  if (stepped) {
    const total = end.hipX - hip0
    const stepEnd = metrics.find((m) => m.t >= base[base.length - 1].t && (m.hipX - hip0) / total >= 0.85)
    const dt = stepEnd ? stepEnd.t - at.t : 0
    const status: Status = Math.abs(dt) <= 0.15 ? 'good' : 'warn'
    checks.push({
      id: 'timing',
      title: 'Шаг и удар вместе',
      value: `${dt > 0 ? '+' : ''}${Math.round(dt * 1000)} мс`,
      status,
      text:
        status === 'good'
          ? 'Нога встала вместе с ударом.'
          : dt > 0
            ? 'Нога встаёт позже удара: удар идёт без опоры.'
            : 'Сначала шаг, потом удар — противник видит атаку заранее.'
    })
  }

  const leanStatus: Status = at.lean <= 25 ? 'good' : stepped && at.lean <= 35 ? 'warn' : 'bad'
  checks.push({
    id: 'lean',
    title: 'Наклон корпуса',
    value: `${Math.round(at.lean)}°`,
    status: leanStatus,
    text:
      leanStatus === 'good'
        ? 'Корпус над ногами.'
        : stepped
          ? 'Корпус сильно уходит вперёд. Дистанцию даёт шаг, а не наклон.'
          : 'Наклон вместо шага: теряется равновесие, голова идёт к противнику.'
  })

  return { found: true, hit, onset, metrics, checks }
}
