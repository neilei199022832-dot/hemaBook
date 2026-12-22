import * as THREE from 'three'

/**
 * Подол рыцаря — ткань: сетка частиц с весом, пришитая к поясу. Она запаздывает за движением,
 * собирается в складки и ложится на ноги. Полотнище из Blender (skirt_front, skirt_back) натянуто
 * на эту сетку: рваный край и мелкие складки остаются от модели, крупное движение даёт расчёт.
 */

/** Опоры ткани в мировых координатах */
export interface ClothBody {
  /** Середина пояса: таз + SKIRT_Y вдоль позвоночника */
  belt: THREE.Vector3
  spine: THREE.Vector3
  fwd: THREE.Vector3
  /** [таз, колено, стопа] левой и правой ноги */
  legs: [THREE.Vector3, THREE.Vector3, THREE.Vector3][]
}

/** Форма полотнища в покое — те же числа в parts.py (BELT, skirt_panel, build_skirt) */
const BELT = [0.157, 0.144, 0.13]
const TOP = 0.02
const FLARE = 0.05
const UV_SPAN = 2.2
export const PANELS = {
  skirtF: { phi: 0, span: 1.62, length: 0.545, side: 1, z0: 0.13 },
  skirtB: { phi: Math.PI, span: 2, length: 0.67, side: -1, z0: -0.115 }
} as const
export type PanelName = keyof typeof PANELS

/** Зубцы рваного края длиннее самого полотнища */
const V_MAX = 1.12
/** Запас ширины к низу: из него получаются складки */
const FULLNESS = 0.3
const STEP = 1 / 120
const ITERATIONS = 6
const DRAG = 2.4
/** Предел скорости ткани, м/с: рывок позы не выстреливает краем */
const V_LIMIT = 7
/** Доля пути, на которую ткань за шаг выбирается из-за ноги */
const RETURN = 0.12
/** Наибольший толчок ноги за одну проверку, м */
const PUSH = 0.018
const MAX_STEPS = 8
/** Доля движения пояса, которую ткань получает сразу: на шаге полотнище отстаёт, но не взлетает флагом */
const CARRY = 0.55
/** Боец замер: за это время, с, ткань успокаивается, дальше расчёт не нужен */
const REST = 1.6
const GRAVITY = 9.8
/** Скачок позы (новая сцена, перемотка) или долгий перерыв: ткань не догоняет его, а укладывается заново */
const JUMP = 0.06
/** Быстрее таз и ноги в сценах не движутся (наибольшее — 2.2 и 4.4 м/с), м/с */
const BELT_SPEED = 3.5
const LEG_SPEED = 6.5
const PAUSE = 0.25
const SETTLE_STEPS = 110

/** Радиусы ноги вместе с пластинами: таз, бедро у колена, колено, икра, щиколотка */
const R_HIP = 0.112
const R_THIGH = 0.108
const R_KNEE_UP = 0.1
/** Вместе с остриём чашки */
const R_KNEE = 0.126
const R_CALF = 0.09
const R_ANKLE = 0.066

/** До этой глубины под поясом ткань лежит поверх подкладки (skirt_waist) */
const WAIST = 0.14

const NU = 17
const NV = 12

/** Точка полотнища в покое в системе пояса: X влево, Y вверх, Z вперёд */
function rest(phi: number, v: number, length: number, out: THREE.Vector3) {
  const a = FLARE * v - 0.008
  const s = Math.sin(phi)
  const c = Math.cos(phi)
  const w = BELT[0] + a
  const d = (c >= 0 ? BELT[1] : BELT[2]) + a
  const r = 1 / Math.pow(Math.pow(Math.abs(s) / w, 2.4) + Math.pow(Math.abs(c) / d, 2.4), 1 / 2.4)
  return out.set(r * s, TOP - length * v, r * c)
}

/** Точка системы пояса в мировых координатах */
function place(h: THREE.Vector3, { belt, spine, fwd }: ClothBody) {
  return new THREE.Vector3().crossVectors(spine, fwd).normalize().multiplyScalar(h.x)
    .add(belt).addScaledVector(spine, h.y).addScaledVector(fwd, h.z)
}

/** Веса кубической интерполяции и её производной */
function cubic(t: number, w: Float32Array, d: Float32Array) {
  const t2 = t * t
  const t3 = t2 * t
  w[0] = -0.5 * t3 + t2 - 0.5 * t
  w[1] = 1.5 * t3 - 2.5 * t2 + 1
  w[2] = -1.5 * t3 + 2 * t2 + 0.5 * t
  w[3] = 0.5 * t3 - 0.5 * t2
  d[0] = -1.5 * t2 + 2 * t - 0.5
  d[1] = 4.5 * t2 - 5 * t
  d[2] = -4.5 * t2 + 4 * t + 0.5
  d[3] = 1.5 * t2 - t
}

interface Skin {
  geometry: THREE.BufferGeometry
  /** Узлы сетки по u и v (по 4), веса и производные */
  iu: Uint8Array
  iv: Uint8Array
  wu: Float32Array
  wv: Float32Array
  du: Float32Array
  dv: Float32Array
  /** Отступ от сетки по нормали и сторона (лицо 1, изнанка −1) */
  lift: Float32Array
  face: Float32Array
}

export class SkirtPanel {
  private readonly pos = new Float32Array(NU * NV * 3)
  private readonly old = new Float32Array(NU * NV * 3)
  /** Связи: [a, b] парами, длины и жёсткость */
  private readonly pairs: Uint16Array
  private readonly len: Float32Array
  private readonly stiff: Float32Array
  /** Наибольшее расстояние частицы до пояса вдоль полотнища */
  private readonly tether = new Float32Array(NU * NV)
  private readonly anchors: THREE.Vector3[] = []
  private readonly home: THREE.Vector3[] = []
  private readonly skins: Skin[] = []
  private readonly prev: THREE.Vector3[] = []
  private readonly cfg: (typeof PANELS)[PanelName]
  private basis: [THREE.Vector3, THREE.Vector3] | null = null
  private last = -1
  /** Сколько секунд боец стоит неподвижно */
  private still = 0

  constructor(name: PanelName) {
    const cfg = (this.cfg = PANELS[name])
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const phi = cfg.phi - cfg.span / 2 + (cfg.span * i) / (NU - 1)
        this.home.push(rest(phi, (V_MAX * j) / (NV - 1), cfg.length, new THREE.Vector3()))
      }
    this.anchors = this.home.slice(0, NU)
    const pairs: number[] = []
    const len: number[] = []
    const stiff: number[] = []
    const link = (i0: number, j0: number, i1: number, j1: number, k: number) => {
      if (i1 < 0 || i1 >= NU || j1 >= NV) return
      const a = j0 * NU + i0
      const b = j1 * NU + i1
      const d = this.home[a].clone().sub(this.home[b])
      // Ткань книзу шире, чем полотнище в покое: лишнее уходит в складки
      const wide = 1 + (FULLNESS * (j0 + j1)) / 2 / (NV - 1)
      const across = Math.hypot(d.x, d.z) * (i0 === i1 ? 1 : wide)
      pairs.push(a, b)
      len.push(Math.hypot(across, d.y))
      stiff.push(k)
    }
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        link(i, j, i, j + 1, 1)
        link(i, j, i + 1, j, 0.9)
        link(i, j, i + 1, j + 1, 0.35)
        link(i, j, i - 1, j + 1, 0.35)
        // Слабое сопротивление изгибу: складки широкие, как у плотной шерсти
        link(i, j, i + 2, j, 0.05)
        link(i, j, i, j + 2, 0.08)
        this.tether[j * NU + i] = j ? this.tether[(j - 1) * NU + i] + this.home[j * NU + i].distanceTo(this.home[(j - 1) * NU + i]) : 0
      }
    this.pairs = new Uint16Array(pairs)
    this.len = new Float32Array(len)
    this.stiff = new Float32Array(stiff)
  }

  /** Натянуть деталь модели на сетку. Возвращает собственную копию геометрии: у каждого бойца она своя */
  bind(source: THREE.BufferGeometry) {
    const { phi: phi0, span, length, z0 } = this.cfg
    const geometry = source.clone()
    const p = source.attributes.position
    const n = source.attributes.normal
    const uv = source.attributes.uv
    const count = p.count
    const skin: Skin = {
      geometry, iu: new Uint8Array(count * 4), iv: new Uint8Array(count * 4),
      wu: new Float32Array(count * 4), wv: new Float32Array(count * 4),
      du: new Float32Array(count * 4), dv: new Float32Array(count * 4),
      lift: new Float32Array(count), face: new Float32Array(count)
    }
    const r = new THREE.Vector3()
    const out = new THREE.Vector3()
    const w = new Float32Array(4)
    const d = new Float32Array(4)
    const put = (t: number, size: number, i: number, idx: Uint8Array, ww: Float32Array, dd: Float32Array) => {
      const x = Math.min(size - 1, Math.max(0, t * (size - 1)))
      const k = Math.min(size - 2, Math.floor(x))
      cubic(x - k, w, d)
      for (let m = 0; m < 4; m++) {
        idx[i * 4 + m] = Math.min(size - 1, Math.max(0, k - 1 + m))
        ww[i * 4 + m] = w[m]
        dd[i * 4 + m] = d[m]
      }
    }
    for (let i = 0; i < count; i++) {
      const u = (uv.getX(i) * UV_SPAN) / span
      const v = (TOP - p.getY(i)) / length
      put(u, NU, i, skin.iu, skin.wu, skin.du)
      put(v / V_MAX, NV, i, skin.iv, skin.wv, skin.dv)
      const phi = phi0 - span / 2 + span * u
      rest(phi, v, length, r)
      out.set(Math.sin(phi), 0, Math.cos(phi))
      skin.lift[i] = (p.getX(i) - r.x) * out.x + (p.getZ(i) + z0 - r.z) * out.z
      skin.face[i] = n.getX(i) * out.x + n.getZ(i) * out.z >= 0 ? 1 : -1
    }
    this.skins.push(skin)
    return geometry
  }

  update(body: ClothBody, now: number) {
    const marks = [body.belt, ...body.legs.flat()]
    const dt = (now - this.last) / 1000
    const jumped = !this.prev.length || dt > PAUSE || marks.some((m, i) => m.distanceTo(this.prev[i]) > JUMP + (i ? LEG_SPEED : BELT_SPEED) * dt)
    this.last = now
    if (jumped || !this.basis) {
      marks.forEach((m, i) => (this.prev[i] ??= new THREE.Vector3()).copy(m))
      this.basis = [body.spine.clone(), body.fwd.clone()]
      // Крошечная волна выводит ткань из равновесия, иначе складки не начнутся
      this.home.forEach((h, i) => place(h, body).addScaledVector(body.fwd, 0.004 * Math.sin(i * 2.4)).toArray(this.pos, i * 3))
      this.old.set(this.pos)
    }
    const from = this.prev.map((p) => p.clone())
    const moved = jumped || marks.some((m, i) => m.distanceTo(from[i]) > 0.0008) || this.basis[1].distanceTo(body.fwd) > 0.002
    this.still = moved ? 0 : this.still + dt
    if (this.still > REST) return
    const was = Float32Array.from(this.pos)
    const [spine0, fwd0] = this.basis
    const steps = jumped ? SETTLE_STEPS : Math.min(MAX_STEPS, Math.max(1, Math.ceil(dt / STEP - 0.01)))
    const h = jumped ? 1 / 60 : Math.min(dt, MAX_STEPS * STEP) / steps
    // Ноги и пояс ведём плавно между кадрами: быстрый шаг не проскакивает сквозь ткань
    const now3 = from.map((p) => p.clone())
    const mid: ClothBody = {
      belt: now3[0], spine: new THREE.Vector3(), fwd: new THREE.Vector3(),
      legs: body.legs.map((_, k) => now3.slice(1 + k * 3, 4 + k * 3) as [THREE.Vector3, THREE.Vector3, THREE.Vector3])
    }
    if (h > 1e-4)
      for (let s = 1; s <= steps; s++) {
        const t = s / steps
        const before = mid.belt.clone()
        now3.forEach((p, i) => p.lerpVectors(from[i], marks[i], t))
        if (!jumped) this.carry(before.subVectors(mid.belt, before).multiplyScalar(CARRY))
        mid.spine.lerpVectors(spine0, body.spine, t).normalize()
        mid.fwd.lerpVectors(fwd0, body.fwd, t)
        mid.fwd.addScaledVector(mid.spine, -mid.fwd.dot(mid.spine)).normalize()
        this.step(h, this.anchors.map((a) => place(a, mid)), mid, jumped ? 5 : DRAG)
      }
    // Под конец движение плавно гаснет: зажатый между латами край иначе дрожит без остановки
    const calm = (this.still / REST) ** 2
    if (calm > 0)
      for (let i = NU * 3; i < this.pos.length; i++) {
        const back = (was[i] - this.pos[i]) * calm
        this.pos[i] += back
        this.old[i] += back
      }
    marks.forEach((m, i) => this.prev[i].copy(m))
    spine0.copy(body.spine)
    fwd0.copy(body.fwd)
    this.skins.forEach((s) => this.drape(s))
  }

  private carry(d: THREE.Vector3) {
    for (let i = NU * 3; i < this.pos.length; i++) {
      const k = d.getComponent(i % 3)
      this.pos[i] += k
      this.old[i] += k
    }
  }

  private step(h: number, pins: THREE.Vector3[], body: ClothBody, drag: number) {
    const { pos, old, pairs, len, stiff, tether } = this
    const keep = Math.exp(-drag * h)
    const vMax = V_LIMIT * h
    for (let i = NU * 3; i < pos.length; i++) {
      const v = Math.max(-vMax, Math.min(vMax, (pos[i] - old[i]) * keep))
      old[i] = pos[i]
      pos[i] += v - (i % 3 === 1 ? GRAVITY * h * h : 0)
    }
    pins.forEach((p, i) => p.toArray(pos, i * 3))
    for (let it = 0; it < ITERATIONS; it++) {
      for (let c = 0; c < len.length; c++) {
        const a = pairs[c * 2] * 3
        const b = pairs[c * 2 + 1] * 3
        const dx = pos[b] - pos[a]
        const dy = pos[b + 1] - pos[a + 1]
        const dz = pos[b + 2] - pos[a + 2]
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6
        const wa = a < NU * 3 ? 0 : 1
        const wb = b < NU * 3 ? 0 : 1
        if (!(wa + wb)) continue
        const k = (stiff[c] * (d - len[c])) / d / (wa + wb)
        pos[a] += dx * k * wa
        pos[a + 1] += dy * k * wa
        pos[a + 2] += dz * k * wa
        pos[b] -= dx * k * wb
        pos[b + 1] -= dy * k * wb
        pos[b + 2] -= dz * k * wb
      }
      // Длинные нити от пояса: полотнище не растягивается под своим весом
      for (let i = NU; i < NU * NV; i++) {
        const t = (i % NU) * 3
        const q = i * 3
        const dx = pos[q] - pos[t]
        const dy = pos[q + 1] - pos[t + 1]
        const dz = pos[q + 2] - pos[t + 2]
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (d <= tether[i]) continue
        const k = tether[i] / d
        pos[q] = pos[t] + dx * k
        pos[q + 1] = pos[t + 1] + dy * k
        pos[q + 2] = pos[t + 2] + dz * k
      }
      if (it % 2 === 1) this.collide(body)
    }
  }

  private collide(body: ClothBody) {
    this.waist(body)
    const [l, r] = body.legs
    this.capsule(l[0], r[0], R_HIP, R_HIP, body.fwd)
    for (const [hip, knee, foot] of body.legs) {
      this.capsule(hip, knee, R_THIGH, R_KNEE_UP, body.fwd)
      this.capsule(knee, knee, R_KNEE, R_KNEE, body.fwd)
      this.capsule(knee, foot, R_CALF, R_ANKLE, body.fwd)
    }
    for (let i = NU * 3 + 1; i < this.pos.length; i += 3) if (this.pos[i] < 0.012) this.pos[i] = 0.012
  }

  /** Под поясом ткань не проваливается внутрь подкладки */
  private waist({ belt, spine, fwd }: ClothBody) {
    const { pos, old } = this
    const X = new THREE.Vector3().crossVectors(spine, fwd).normalize()
    const p = new THREE.Vector3()
    for (let q = NU * 3; q < pos.length; q += 3) {
      p.set(pos[q] - belt.x, pos[q + 1] - belt.y, pos[q + 2] - belt.z)
      const y = p.dot(spine)
      if (y < -WAIST) continue
      const x = p.dot(X)
      const z = p.dot(fwd)
      const c = Math.pow(Math.abs(x) / BELT[0], 2.4) + Math.pow(Math.abs(z) / (z > 0 ? BELT[1] : BELT[2]), 2.4)
      if (c >= 1 || c < 1e-3) continue
      const k = Math.min(Math.pow(c, -1 / 2.4) - 1, 0.15)
      p.copy(X).multiplyScalar(x * k).addScaledVector(fwd, z * k)
      for (let m = 0; m < 3; m++) {
        const d = p.getComponent(m)
        pos[q + m] += d
        old[q + m] += d
      }
    }
  }

  /**
   * Нога a–b с радиусом от ra до rb. Ткань выходит из неё только на свою сторону (переднее полотнище — вперёд,
   * заднее — назад): если толкать в ближайшую сторону, ткань между ногами мечется от одной к другой
   */
  private capsule(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number, fwd: THREE.Vector3) {
    const { pos, old } = this
    const ax = b.x - a.x
    const ay = b.y - a.y
    const az = b.z - a.z
    const l2 = ax * ax + ay * ay + az * az
    const along = l2 > 1e-8 ? (fwd.x * ax + fwd.y * ay + fwd.z * az) / l2 : 0
    const s = this.cfg.side
    let nx = (fwd.x - ax * along) * s
    let ny = (fwd.y - ay * along) * s
    let nz = (fwd.z - az * along) * s
    const nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
    nx /= nl
    ny /= nl
    nz /= nl
    for (let q = NU * 3; q < pos.length; q += 3) {
      const px = pos[q] - a.x
      const py = pos[q + 1] - a.y
      const pz = pos[q + 2] - a.z
      const raw = l2 > 1e-8 ? (px * ax + py * ay + pz * az) / l2 : 0
      const t = Math.min(1, Math.max(0, raw))
      const dx = px - ax * t
      const dy = py - ay * t
      const dz = pz - az * t
      const R = ra + (rb - ra) * t
      const depth = dx * nx + dy * ny + dz * nz
      const side2 = dx * dx + dy * dy + dz * dz - depth * depth
      if (side2 >= R * R) continue
      const out = Math.sqrt(R * R - side2)
      if (depth >= out) continue
      let k = out - depth
      if (depth < -out) {
        // Ткань осталась за ногой — выбирается постепенно, без рывка
        if (raw !== t || l2 < 1e-8 || depth < -2 * R) continue
        // К границе сила сходит на нет, иначе край то тянет, то отпускает
        k *= RETURN * Math.min(1, (depth + 2 * R) / (0.6 * R))
      } else if ((l2 < 1e-8 || raw !== t) && depth < 0) k *= 1 + depth / out
      k = Math.min(k, PUSH)
      const mx = nx * k
      const my = ny * k
      const mz = nz * k
      pos[q] += mx
      pos[q + 1] += my
      pos[q + 2] += mz
      // Толчок не становится скоростью, а о латы ткань трётся
      old[q] += mx + (pos[q] - old[q] - mx) * 0.1
      old[q + 1] += my + (pos[q + 1] - old[q + 1] - my) * 0.1
      old[q + 2] += mz + (pos[q + 2] - old[q + 2] - mz) * 0.1
    }
  }

  /** Перенести сетку на деталь: положение, отступ по нормали и сама нормаль */
  private drape(s: Skin) {
    const { pos } = this
    const P = s.geometry.attributes.position as THREE.BufferAttribute
    const N = s.geometry.attributes.normal as THREE.BufferAttribute
    const pa = P.array as Float32Array
    const na = N.array as Float32Array
    for (let i = 0; i < P.count; i++) {
      let x = 0, y = 0, z = 0, ux = 0, uy = 0, uz = 0, vx = 0, vy = 0, vz = 0
      const o = i * 4
      for (let b = 0; b < 4; b++) {
        const row = s.iv[o + b] * NU
        const wv = s.wv[o + b]
        const dv = s.dv[o + b]
        for (let a = 0; a < 4; a++) {
          const q = (row + s.iu[o + a]) * 3
          const w = s.wu[o + a] * wv
          const du = s.du[o + a] * wv
          const dw = s.wu[o + a] * dv
          const px = pos[q]
          const py = pos[q + 1]
          const pz = pos[q + 2]
          x += px * w
          y += py * w
          z += pz * w
          ux += px * du
          uy += py * du
          uz += pz * du
          vx += px * dw
          vy += py * dw
          vz += pz * dw
        }
      }
      // u идёт влево, v — вниз: v × u смотрит наружу
      let nx = vy * uz - vz * uy
      let ny = vz * ux - vx * uz
      let nz = vx * uy - vy * ux
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      nx /= l
      ny /= l
      nz /= l
      const k = s.lift[i]
      pa[i * 3] = x + nx * k
      pa[i * 3 + 1] = y + ny * k
      pa[i * 3 + 2] = z + nz * k
      const f = s.face[i]
      na[i * 3] = nx * f
      na[i * 3 + 1] = ny * f
      na[i * 3 + 2] = nz * f
    }
    P.needsUpdate = N.needsUpdate = true
  }

  dispose() {
    this.skins.forEach((s) => s.geometry.dispose())
  }
}
