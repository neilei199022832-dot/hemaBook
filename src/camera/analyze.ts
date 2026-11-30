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

export type HandsLevel = 'overhead' | 'head' | 'forward' | 'waist' | 'low'

export interface FrameMetrics {
  t: number
  elbowL: number
  elbowR: number
  /** Видимость рук 0…1 (дальняя рука при съёмке сбоку часто закрыта) */
  visL: number
  visR: number
  /** Наклон корпуса от вертикали, градусы */
  lean: number
  /** Вытянутость рук: расстояние плечи → кисти / длина руки (1 — прямая рука) */
  reach: number
  /** Кисти (середина между запястьями) в единицах роста в кадре */
  hands: [number, number]
  /** Таз по горизонтали в единицах роста — для шага */
  hipX: number
  /** Ширина стойки в единицах роста */
  stance: number
  /** Какая стопа дальше вправо по кадру: для смены ноги */
  leftFootRight: boolean
  handsLevel: HandsLevel
}

const vis = (...ls: Lm[]) => Math.min(...ls.map((l) => l.visibility ?? 1))

export function frameMetrics(f: PoseFrame): FrameMetrics | null {
  const w = f.world
  const im = f.img
  if (w.length < 29 || im.length < 29) return null
  const a = f.aspect

  const elbowL = jointAngle(w[P.lShoulder], w[P.lElbow], w[P.lWrist])
  const elbowR = jointAngle(w[P.rShoulder], w[P.rElbow], w[P.rWrist])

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

  // Рост в кадре: от середины плеч до середины лодыжек
  const [sx, sy] = sq(im[P.lShoulder], a).map((x, i) => (x + sq(im[P.rShoulder], a)[i]) / 2)
  const [ax, ay] = sq(im[P.lAnkle], a).map((x, i) => (x + sq(im[P.rAnkle], a)[i]) / 2)
  const H = Math.hypot(sx - ax, sy - ay) || 1
  const [hx, hy] = sq(im[P.lHip], a).map((x, i) => (x + sq(im[P.rHip], a)[i]) / 2)
  const [wx, wy] = sq(im[P.lWrist], a).map((x, i) => (x + sq(im[P.rWrist], a)[i]) / 2)
  const [lax] = sq(im[P.lAnkle], a)
  const [rax] = sq(im[P.rAnkle], a)
  const noseY = im[P.nose].y

  const handsLevel: HandsLevel =
    wy < noseY - 0.04
      ? 'overhead'
      : wy < sy
        ? 'head'
        : reach > 0.85 && wy < hy - (hy - sy) * 0.3
          ? 'forward'
          : wy < hy + 0.02
            ? 'waist'
            : 'low'

  return {
    t: f.t,
    elbowL,
    elbowR,
    visL: vis(w[P.lShoulder], w[P.lElbow], w[P.lWrist]),
    visR: vis(w[P.rShoulder], w[P.rElbow], w[P.rWrist]),
    lean,
    reach,
    hands: [wx / H, wy / H],
    hipX: hx / H,
    stance: Math.abs(lax - rax) / H,
    leftFootRight: lax > rax,
    handsLevel
  }
}

/** Положение рук → на какую стойку похоже (меча камера не видит) */
export const HANDS_LABEL: Record<HandsLevel, string> = {
  overhead: 'Руки над головой — как Vom Tag',
  head: 'Руки у головы — как Ochs',
  forward: 'Руки вытянуты вперёд — как Langort',
  waist: 'Руки у пояса — как Pflug или средняя стойка',
  low: 'Руки внизу — как Alber'
}

export type Status = 'good' | 'warn' | 'bad' | 'unknown'

export interface Check {
  id: 'elbows' | 'reach' | 'step' | 'timing' | 'lean'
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
  metrics: FrameMetrics[]
  checks: Check[]
}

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
export function analyzeStrike(frames: PoseFrame[]): StrikeAnalysis {
  const metrics = frames.map(frameMetrics).filter((m): m is FrameMetrics => !!m)
  const none = (reason: string): StrikeAnalysis => ({ found: false, reason, hit: -1, metrics, checks: [] })
  if (metrics.length < 10) return none('Камера почти не видела вас целиком. Встаньте так, чтобы в кадре были голова и стопы.')

  // Скорость кистей, роста в секунду
  const speed = smooth(
    metrics.map((m, i) => {
      if (!i) return 0
      const p = metrics[i - 1]
      const dt = m.t - p.t || 1 / 30
      return Math.hypot(m.hands[0] - p.hands[0], m.hands[1] - p.hands[1]) / dt
    })
  )
  let peak = 0
  speed.forEach((s, i) => (s > speed[peak] ? (peak = i) : 0))
  if (speed[peak] < 1.2) return none('Не нашёл удара: руки двигались слишком медленно. Ударьте в полную силу.')

  // Удар — самая вытянутая поза, в которую руки быстро выпрямились из согнутых.
  // Замах тоже быстрый, но руки в нём сгибаются; возврат в стойку — руки сокращаются.
  const rise = (i: number) => {
    let low = metrics[i].reach
    for (let k = i; k >= 0 && metrics[i].t - metrics[k].t <= 0.6; k--) low = Math.min(low, metrics[k].reach)
    return metrics[i].reach - low
  }
  let best = -1
  metrics.forEach((m, i) => {
    if (rise(i) >= 0.12 && (best < 0 || m.reach > metrics[best].reach)) best = i
  })
  if (best < 0) return none('Не нашёл удара: руки не выпрямлялись. Начните из стойки и ударьте до конца.')
  // Первый кадр, где вытянутость почти максимальна: момент, когда руки «дошли»
  let hit = best
  for (let i = best; i >= 0 && metrics[best].t - metrics[i].t < 0.35; i--) {
    if (metrics[i].reach >= metrics[best].reach - 0.015) hit = i
    else break
  }
  peak = metrics.reduce((pk, m, i) => (m.t <= metrics[hit].t && speed[i] > speed[pk] ? i : pk), 0)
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
  const shift = Math.abs(end.hipX - hip0)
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

  return { found: true, hit, metrics, checks }
}
