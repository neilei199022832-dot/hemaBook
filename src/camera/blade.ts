import { P, type Lm } from './analyze'

/**
 * Поиск клинка на картинке. Модель позы меча не видит, а угадывать его по линии между кистями
 * ненадёжно: на рукояти кисти почти сливаются, и линия показывает куда угодно.
 * Клинок же — тонкая прямая полоса, которая начинается у кистей. Перебираем направления от кистей
 * и ищем то, где такая полоса есть почти на всей длине меча.
 *
 * Полосы фона (косяк двери, шведская стенка, корешки книг) отсекаем сравнением с фоном: камера
 * стоит на месте, поэтому фон — это то, что не меняется, пока человек меняет положение рук.
 */

/** Высота уменьшенного снимка: рост в нём 100–190 пикселей, клинок — 3–5 пикселей в ширину */
const VIEW_H = 288

export interface GrayView {
  w: number
  h: number
  /** Яркость 0…255 */
  data: Uint8Array
}

export interface Blade {
  /** Куда смотрит остриё на картинке, градусы: 0 — вправо, 90 — вверх */
  angle: number
  /** Уверенность 0…1 */
  score: number
}

const weight = (a: Lm, b: Lm) => Math.min(a.visibility ?? 1, b.visibility ?? 1) ** 2 + 0.001

/**
 * Положение рукояти в долях кадра. Обе кисти держат один меч, поэтому верим той,
 * которую видно лучше: закрытую корпусом руку модель выдумывает.
 */
export function gripPoint(img: Lm[]): { x: number; y: number } {
  const l = weight(img[P.lElbow], img[P.lWrist])
  const r = weight(img[P.rElbow], img[P.rWrist])
  const [a, b] = [img[P.lWrist], img[P.rWrist]]
  return { x: (a.x * l + b.x * r) / (l + r), y: (a.y * l + b.y * r) / (l + r) }
}

let canvas: HTMLCanvasElement | null = null

/** Уменьшенный чёрно-белый снимок кадра */
export function grabGray(src: CanvasImageSource, vw: number, vh: number): GrayView | null {
  const h = VIEW_H
  const w = Math.round((vw / vh) * h)
  canvas ??= document.createElement('canvas')
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.imageSmoothingQuality = 'medium'
  ctx.drawImage(src, 0, 0, w, h)
  const d = ctx.getImageData(0, 0, w, h).data
  const data = new Uint8Array(w * h)
  for (let i = 0; i < data.length; i++)
    data[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8
  return { w, h, data }
}

type Pt = [number, number]

/** Части тела, которые сами выглядят как полосы: [точка, точка, полуширина в долях роста] */
const LIMBS: [number, number, number][] = [
  [P.lShoulder, P.lElbow, 0.06],
  [P.rShoulder, P.rElbow, 0.06],
  [P.lElbow, P.lWrist, 0.045],
  [P.rElbow, P.rWrist, 0.045],
  [P.lShoulder, P.lHip, 0.1],
  [P.rShoulder, P.rHip, 0.1],
  [P.lShoulder, P.rHip, 0.1],
  [P.rShoulder, P.lHip, 0.1],
  [P.lHip, P.lKnee, 0.08],
  [P.rHip, P.rKnee, 0.08],
  [P.lKnee, P.lAnkle, 0.06],
  [P.rKnee, P.rAnkle, 0.06],
  [P.lShoulder, P.rShoulder, 0.08],
  [P.nose, P.lEar, 0.1],
  [P.nose, P.rEar, 0.1]
]

/** 1 — здесь тело, полосе верить нельзя */
function bodyMask(pts: Pt[], body: number, w: number, h: number): Uint8Array {
  const mask = new Uint8Array(w * h)
  for (const [a, b, rel] of LIMBS) {
    const r = rel * body
    const [ax, ay] = pts[a]
    const [dx, dy] = [pts[b][0] - ax, pts[b][1] - ay]
    const l2 = dx * dx + dy * dy || 1
    const y1 = Math.min(h - 1, Math.max(ay, ay + dy) + r)
    const x1 = Math.min(w - 1, Math.max(ax, ax + dx) + r)
    for (let y = Math.max(0, Math.floor(Math.min(ay, ay + dy) - r)); y <= y1; y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, ax + dx) - r)); x <= x1; x++) {
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2))
        if ((x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2 <= r * r) mask[y * w + x] = 1
      }
  }
  return mask
}

/** Снимков для фона: столько разных положений рук помним */
const SHOTS = 7
/** Насколько пиксель должен отличаться от фона, чтобы считаться мечом */
const DIFF = 12
/** Контраст, при котором полоса считается чёткой */
const CONTRAST = 9

/** Ищет клинок в кадрах одной неподвижной камеры, попутно запоминая фон */
export class BladeFinder {
  private shots: { grip: Pt; data: Uint8Array }[] = []
  private bg: Uint8Array | null = null

  reset() {
    this.shots = []
    this.bg = null
  }

  /** Фон — медиана снимков с разным положением рук: меч в каждом на своём месте и в медиану не попадает */
  private learn(v: GrayView, grip: Pt, body: number) {
    if (this.shots[0] && this.shots[0].data.length !== v.data.length) this.reset()
    const near = this.shots.findIndex(
      (s) => Math.hypot(s.grip[0] - grip[0], s.grip[1] - grip[1]) < body * 0.09
    )
    // В этом положении рук снимок уже есть
    if (near >= 0) return
    this.shots.push({ grip, data: v.data })
    if (this.shots.length > SHOTS) this.shots.shift()
    const n = this.shots.length
    if (n < 3) return
    const bg = new Uint8Array(v.data.length)
    const s = this.shots.map((x) => x.data)
    const vals = new Uint8Array(n)
    for (let i = 0; i < bg.length; i++) {
      // Сортировка вставками: значений мало
      for (let k = 0; k < n; k++) {
        const x = s[k][i]
        let j = k
        while (j > 0 && vals[j - 1] > x) {
          vals[j] = vals[j - 1]
          j--
        }
        vals[j] = x
      }
      bg[i] = vals[n >> 1]
    }
    this.bg = bg
  }

  find(v: GrayView, img: Lm[]): Blade | null {
    const { w, h, data } = v
    const pts = img.map((p): Pt => [p.x * w, p.y * h])
    const mid = (a: number, b: number): Pt => [
      (pts[a][0] + pts[b][0]) / 2,
      (pts[a][1] + pts[b][1]) / 2
    ]
    const [sh, an] = [mid(P.lShoulder, P.rShoulder), mid(P.lAnkle, P.rAnkle)]
    const body = Math.hypot(sh[0] - an[0], sh[1] - an[1])
    if (body < 50) return null
    const g = gripPoint(img)
    const [gx, gy] = [g.x * w, g.y * h]
    this.learn(v, [gx, gy], body)
    const bg = this.bg
    // Пока фон не выучен (руки ещё не двигались), клинком может показаться перекладина или косяк
    if (!bg) return null
    const mask = bodyMask(pts, body, w, h)
    const at = (x: number, y: number) => {
      const [i, j] = [Math.round(x), Math.round(y)]
      return i < 0 || j < 0 || i >= w || j >= h || mask[j * w + i] ? -1 : j * w + i
    }
    const widths = [body * 0.028, body * 0.045]
    /** Тонкая полоса в точке: середина ярче или темнее обеих сторон и не похожа на фон */
    const ridge = (x: number, y: number, nx: number, ny: number): number => {
      const c = at(x, y)
      if (c < 0) return -1
      if (Math.abs(data[c] - bg[c]) < DIFF) return 0
      let best = 0
      for (const d of widths) {
        const [l, r] = [at(x + nx * d, y + ny * d), at(x - nx * d, y - ny * d)]
        if (l < 0 || r < 0) continue
        const [p, q] = [data[c] - data[l], data[c] - data[r]]
        if (p * q > 0) best = Math.max(best, Math.min(Math.abs(p), Math.abs(q)))
      }
      return Math.min(1, best / CONTRAST)
    }
    const step = body * 0.026
    const mean = (cos: number, sin: number, off: number, from: number, to: number) => {
      let sum = 0
      let n = 0
      let all = 0
      for (let r = from * body; r < to * body; r += step) {
        all++
        const q = ridge(gx + cos * r - sin * off, gy - sin * r - cos * off, sin, cos)
        if (q < 0) continue
        sum += q
        n++
      }
      return { v: n ? sum / n : 0, seen: n / all }
    }
    let best: Blade | null = null
    for (let a = 0; a < 360; a += 4) {
      const cos = Math.cos((a * Math.PI) / 180)
      const sin = Math.sin((a * Math.PI) / 180)
      // В Vom Tag остриё часто уходит за край кадра — тогда хватит и видимой части
      const edgeX = (cos > 0 ? w - 1 - gx : gx) / Math.max(1e-6, Math.abs(cos))
      const edgeY = (sin > 0 ? gy : h - 1 - gy) / Math.max(1e-6, Math.abs(sin))
      const end = Math.min(0.66, Math.min(edgeX, edgeY) / body - 0.02)
      if (end < 0.3) continue
      const half = 0.13 + (end - 0.13) / 2
      for (let off = -0.09 * body; off <= 0.09 * body; off += 0.013 * body) {
        const far = mean(cos, sin, off, half, end)
        if (far.seen < 0.5 || far.v < 0.35) continue
        const near = mean(cos, sin, off, 0.13, half)
        const seen = (near.v * near.seen + far.v * far.seen) / (near.seen + far.seen)
        let score = 0.5 * seen + 0.5 * (near.seen > 0.4 ? Math.min(near.v, far.v) : far.v * 0.8)
        // Линия фона не начинается у кистей, а проходит насквозь
        const back = mean(-cos, -sin, -off, 0.25, 0.6)
        if (back.seen > 0.4) score -= back.v * 0.5
        if (score >= 0.35 && (!best || score > best.score)) best = { angle: a, score }
      }
    }
    return best
  }
}
