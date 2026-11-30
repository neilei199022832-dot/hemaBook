import type { Drawable, Joint, Paint, RenderOpts, Scene, Vec2, Vec3 } from './types'
import { BODY, TORSO, solveSkeleton, type Skeleton } from './rig'
import { DEG, add, mul, norm, sub } from './math'
import { samplePose } from './timeline'
import { chainAt } from './chain'
import { pathProgress, scenePaths } from './paths'

/** Камера: чуть спереди-справа от ученика и немного сверху */
let CAM_YAW = 20 * DEG
let CAM_PITCH = 9 * DEG

/** Смена ракурса (для отладочных видов спереди/сверху) */
export function setCamera(yawDeg: number, pitchDeg: number) {
  CAM_YAW = yawDeg * DEG
  CAM_PITCH = pitchDeg * DEG
}
/** Пикселей на метр */
export const SCALE = 160

const DEFAULT_DISTANCE = 2.2

/** Мировые координаты → экран. Возвращает [x, y] в пикселях и глубину (больше — ближе к зрителю) */
function project(p: Vec3): { s: Vec2; d: number } {
  const [x, y, z] = p
  const sx = x * Math.cos(CAM_YAW) - z * Math.sin(CAM_YAW)
  const d = x * Math.sin(CAM_YAW) + z * Math.cos(CAM_YAW)
  // Земля остаётся горизонтальной: по вертикали смещаем только поперечную глубину
  const up = y * Math.cos(CAM_PITCH) - z * Math.cos(CAM_YAW) * Math.sin(CAM_PITCH)
  return { s: [sx * SCALE, -up * SCALE], d }
}

/** Противник стоит в точке distance и смотрит назад (поворот на 180°) */
const toWorld = (p: Vec3, isOpp: boolean, distance: number): Vec3 =>
  isOpp ? [distance - p[0], p[1], -p[2]] : p

/** span — дистанция, под которую строится кадр (чтобы камера не прыгала при её изменении) */
export function sceneBounds(scene: Scene, span?: number) {
  const distance = span ?? (scene.frames[0].opp ? (scene.distance ?? DEFAULT_DISTANCE) : 0)
  const pad = 1.05
  const a = project([-pad, 0, 0]).s
  const b = project([distance + pad, 0, 0]).s
  const top = -2.35 * SCALE
  const bottom = 0.32 * SCALE
  const width = Math.max(b[0] - a[0], 3.1 * SCALE)
  const cx = (a[0] + b[0]) / 2
  return { x: cx - width / 2, y: top, width, height: bottom - top }
}

interface FigurePaints {
  cloth: Paint
  clothFar: Paint
}

/** Толщина контура, px */
const OUTLINE = 2.2

function figure(sk: Skeleton, isOpp: boolean, distance: number, paints: FigurePaints): Drawable[] {
  const W = (p: Vec3) => project(toWorld(p, isOpp, distance))
  const out: Drawable[] = []
  const center = W(sk.pelvis).d
  const isFar = (d: number) => d < center - 0.02

  /** Сегмент конечности: ткань или сталь, дальняя сторона темнее */
  const seg = (a: Vec3, b: Vec3, width: number, mat: 'cloth' | 'steel' | 'dark', bias = 0) => {
    const pa = W(a)
    const pb = W(b)
    const depth = (pa.d + pb.d) / 2 + bias
    const far = isFar(depth)
    const paint: Paint =
      mat === 'cloth' ? (far ? paints.clothFar : paints.cloth) : mat === 'steel' ? (far ? 'steelFar' : 'steel') : 'steelDark'
    out.push({ kind: 'line', pts: [pa.s, pb.s], width: width * SCALE, paint, depth, outline: OUTLINE })
  }
  /** Стальной диск сустава (налокотник, наколенник, наплечник) */
  const disc = (p: Vec3, r: number, bias = 0.002, mat: 'steel' | 'dark' = 'steel') => {
    const q = W(p)
    const far = isFar(q.d)
    out.push({
      kind: 'circle',
      c: q.s,
      r: r * SCALE,
      paint: mat === 'dark' ? 'steelDark' : far ? 'steelFar' : 'steel',
      depth: q.d + bias,
      stroke: OUTLINE
    })
  }

  // ── Ноги: шоссы в цвете команды, стальные поножи и сабатоны ──
  for (const side of ['L', 'R'] as const) {
    const hip = side === 'L' ? sk.hipL : sk.hipR
    const knee = side === 'L' ? sk.kneeL : sk.kneeR
    const foot = side === 'L' ? sk.footL : sk.footR
    const toe = side === 'L' ? sk.toeL : sk.toeR
    seg(hip, knee, 0.13, 'cloth')
    seg(knee, foot, 0.1, 'steel')
    seg(foot, toe, 0.075, 'steel', 0.001)
    disc(knee, 0.058)
  }

  // ── Корпус: сюрко с подолом до середины бедра, пояс ──
  const skirtL = add(sk.hipL, mul(sub(sk.kneeL, sk.hipL), 0.5))
  const skirtR = add(sk.hipR, mul(sub(sk.kneeR, sk.hipR), 0.5))
  out.push({
    kind: 'poly',
    pts: [sk.hipL, sk.hipR, skirtR, skirtL].map((p) => W(p).s),
    paint: paints.cloth,
    depth: center - 0.003,
    stroke: OUTLINE
  })
  // Торс — трапеция от плеч к поясу + объём вдоль позвоночника. Сначала общий контур,
  // затем заливка: так нет лишних линий внутри силуэта
  const rightV = norm(sub(sk.shoulderR, sk.shoulderL))
  const torsoPts = [
    add(sk.chest, mul(rightV, -(TORSO.chestHalf + 0.01))),
    add(sk.chest, mul(rightV, TORSO.chestHalf + 0.01)),
    add(add(sk.pelvis, mul(sk.spine, 0.04)), mul(rightV, TORSO.waistHalf)),
    add(add(sk.pelvis, mul(sk.spine, 0.04)), mul(rightV, -TORSO.waistHalf))
  ].map((p) => W(p).s)
  const spineA = W(add(sk.pelvis, mul(sk.spine, 0.04))).s
  const spineB = W(sk.chest).s
  const tw = 2 * TORSO.waistHalf * SCALE
  out.push({ kind: 'line', pts: [spineA, spineB], width: tw + 2 * OUTLINE, paint: 'outline', depth: center })
  out.push({ kind: 'poly', pts: torsoPts, paint: 'outline', depth: center + 0.0001, stroke: OUTLINE * 2 })
  out.push({ kind: 'line', pts: [spineA, spineB], width: tw, paint: paints.cloth, depth: center + 0.0002 })
  out.push({ kind: 'poly', pts: torsoPts, paint: paints.cloth, depth: center + 0.0003 })
  const beltC = add(sk.pelvis, mul(sk.spine, 0.07))
  seg(add(beltC, mul(sk.faceDir, -0.13)), add(beltC, mul(sk.faceDir, 0.13)), 0.035, 'dark', 0.003)

  // ── Голова: шлем-салад с прорезью забрала и плюмажем ──
  const up: Vec3 = [0, 1, 0]
  const h = W(sk.head)
  const r = BODY.headR
  // Плюмаж — сзади, рисуется под шлемом
  const crestA = add(sk.head, add(mul(up, r * 0.9), mul(sk.faceDir, -0.02)))
  const crestB = add(sk.head, add(mul(up, r * 0.75), mul(sk.faceDir, -0.17)))
  const crestC = add(sk.head, add(mul(up, r * 0.05), mul(sk.faceDir, -0.26)))
  out.push({ kind: 'line', pts: [W(crestA).s, W(crestB).s], width: 0.04 * SCALE, paint: paints.cloth, depth: h.d - 0.001, outline: OUTLINE })
  out.push({ kind: 'line', pts: [W(crestB).s, W(crestC).s], width: 0.028 * SCALE, paint: paints.cloth, depth: h.d - 0.001, outline: OUTLINE })
  // Хвост салада — защита затылка
  const tailA = add(sk.head, add(mul(up, -0.02), mul(sk.faceDir, -0.06)))
  const tailB = add(sk.head, add(mul(up, -0.09), mul(sk.faceDir, -0.16)))
  out.push({ kind: 'line', pts: [W(tailA).s, W(tailB).s], width: 0.06 * SCALE, paint: 'steelFar', depth: h.d - 0.0005, outline: OUTLINE })
  out.push({ kind: 'circle', c: h.s, r: r * SCALE, paint: 'steel', depth: h.d, stroke: OUTLINE })
  // Прорезь забрала
  const slitA = add(sk.head, add(mul(up, 0.01), mul(sk.faceDir, 0.035)))
  const slitB = add(sk.head, add(mul(up, 0.01), mul(sk.faceDir, r * 1.02)))
  out.push({ kind: 'line', pts: [W(slitA).s, W(slitB).s], width: 0.022 * SCALE, paint: 'steelDark', depth: h.d + 0.001 })
  // Бевор — нижняя часть лица
  const bev = add(sk.head, add(mul(up, -0.06), mul(sk.faceDir, 0.05)))
  out.push({ kind: 'circle', c: W(bev).s, r: 0.065 * SCALE, paint: 'steelFar', depth: h.d - 0.0008, stroke: OUTLINE })

  // ── Руки: рукава, стальные наручи, налокотники, наплечники, латные перчатки ──
  for (const side of ['L', 'R'] as const) {
    const sh = side === 'L' ? sk.shoulderL : sk.shoulderR
    const el = side === 'L' ? sk.elbowL : sk.elbowR
    const wrist = side === 'L' ? sk.wristL : sk.wristR
    const hand = side === 'L' ? sk.handL : sk.handR
    seg(sh, el, 0.095, 'cloth', 0.01)
    seg(el, wrist, 0.085, 'steel', 0.01)
    // Раструб перчатки: от запястья к кулаку на рукояти
    seg(wrist, hand, 0.08, 'dark', 0.011)
    disc(el, 0.05, 0.012)
    disc(sh, 0.078, 0.011)
  }

  // ── Меч ──
  const g = sk.guardAxis
  const dir = sk.dir
  const at = (k: number, w = 0) => W(add(add(sk.hilt, mul(dir, k)), mul(g, w))).s
  const hiltP = W(sk.hilt)
  const tipP = W(sk.tip)
  const swordDepth = Math.max(hiltP.d, tipP.d) + 0.05
  const L = BODY.blade
  // Клинок сужается к острию; ширина видна, когда клинок повёрнут плашмя
  out.push({
    kind: 'poly',
    pts: [at(0, 0.024), at(L * 0.82, 0.017), at(L), at(L * 0.82, -0.017), at(0, -0.024)],
    paint: 'blade',
    depth: swordDepth,
    stroke: 1.4
  })
  out.push({ kind: 'line', pts: [at(0.03), at(L * 0.62)], width: 0.007 * SCALE, paint: 'fuller', depth: swordDepth + 0.0005 })
  // Рукоять, гарда, навершие
  out.push({ kind: 'line', pts: [at(0), at(-BODY.grip)], width: 0.034 * SCALE, paint: 'grip', depth: swordDepth + 0.001, outline: 1.6 })
  for (const k of [-0.06, -0.12, -0.18]) {
    out.push({ kind: 'line', pts: [at(k, 0.017), at(k - 0.02, -0.017)], width: 1.2, paint: 'outline', depth: swordDepth + 0.0012, opacity: 0.5 })
  }
  const cA = W(sk.crossA).s
  const cB = W(sk.crossB).s
  out.push({ kind: 'line', pts: [cA, cB], width: 0.024 * SCALE, paint: 'hilt', depth: swordDepth + 0.002, outline: 1.6 })
  for (const c of [cA, cB]) out.push({ kind: 'circle', c, r: 0.019 * SCALE, paint: 'hilt', depth: swordDepth + 0.0021, stroke: 1.6 })
  const pm = W(sk.pommel).s
  out.push({ kind: 'circle', c: pm, r: 0.036 * SCALE, paint: 'hilt', depth: swordDepth + 0.002, stroke: 1.6 })
  out.push({ kind: 'circle', c: pm, r: 0.015 * SCALE, paint: 'steel', depth: swordDepth + 0.0022 })

  // Латные перчатки поверх рукояти
  for (const hand of [sk.handL, sk.handR]) {
    const p = W(hand)
    out.push({ kind: 'circle', c: p.s, r: 0.046 * SCALE, paint: 'steelDark', depth: swordDepth + 0.003, stroke: OUTLINE })
  }
  return out
}

/** Ближайшая точка между двумя отрезками (для отметки связки) */
function closestBetween(a0: Vec3, a1: Vec3, b0: Vec3, b1: Vec3): { p: Vec3; dist: number } {
  let best = { p: a0, dist: Infinity }
  const N = 24
  for (let i = 0; i <= N; i++) {
    const ta = i / N
    const pa: Vec3 = [a0[0] + (a1[0] - a0[0]) * ta, a0[1] + (a1[1] - a0[1]) * ta, a0[2] + (a1[2] - a0[2]) * ta]
    for (let j = 0; j <= N; j++) {
      const tb = j / N
      const pb: Vec3 = [b0[0] + (b1[0] - b0[0]) * tb, b0[1] + (b1[1] - b0[1]) * tb, b0[2] + (b1[2] - b0[2]) * tb]
      const d = Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2])
      if (d < best.dist) best = { p: [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2], dist: d }
    }
  }
  return best
}

/** Подсветка кинетической цепи бойца поверх фигуры */
function chainOverlay(scene: Scene, time: number, sk: Skeleton, distance: number): Drawable[] {
  const st = chainAt(scene, time)
  if (!st) return []
  const W = (p: Vec3) => project(toWorld(p, false, distance)).s
  const out: Drawable[] = []
  const line = (a: Vec3, b: Vec3, width: number, v: number) => {
    if (v < 0.03) return
    out.push({ kind: 'line', pts: [W(a), W(b)], width: width * SCALE, paint: 'chain', depth: 50, opacity: 0.85 * v })
  }
  line(sk.hipL, sk.kneeL, 0.11, st.legs)
  line(sk.kneeL, sk.footL, 0.09, st.legs)
  line(sk.hipR, sk.kneeR, 0.11, st.legs)
  line(sk.kneeR, sk.footR, 0.09, st.legs)
  line(sk.hipL, sk.hipR, 0.16, st.pelvis)
  line(sk.pelvis, add(sk.pelvis, mul(sk.spine, 0.12)), 0.2, st.pelvis)
  line(add(sk.pelvis, mul(sk.spine, 0.12)), sk.chest, 0.2, st.torso)
  line(sk.shoulderL, sk.shoulderR, 0.1, st.torso)
  line(sk.shoulderL, sk.elbowL, 0.08, st.arms)
  line(sk.elbowL, sk.wristL, 0.07, st.arms)
  line(sk.shoulderR, sk.elbowR, 0.08, st.arms)
  line(sk.elbowR, sk.wristR, 0.07, st.arms)
  line(sk.hilt, add(sk.hilt, mul(sk.dir, 0.35)), 0.035, st.arms)
  return out
}

/** Точка сустава на скелете */
export function jointPoint(sk: Skeleton, j: Joint): Vec3 {
  switch (j) {
    case 'wristL':
      return sk.handL
    case 'wristR':
      return sk.handR
    case 'elbowL':
      return sk.elbowL
    case 'elbowR':
      return sk.elbowR
    case 'shoulderL':
      return sk.shoulderL
    case 'shoulderR':
      return sk.shoulderR
    case 'kneeL':
      return sk.kneeL
    case 'kneeR':
      return sk.kneeR
    case 'lowBack':
      return add(sk.pelvis, mul(sk.spine, 0.14))
  }
}

/** Красные пульсирующие метки на перегруженных суставах */
function strainOverlay(scene: Scene, time: number, sk: Skeleton, distance: number, frame: number, since: number): Drawable[] {
  const joints = scene.frames[frame]?.strain
  if (!joints?.length || since < 0) return []
  const k = Math.min(1, since / 0.25)
  const pulse = 1 + 0.25 * Math.sin(time * 9)
  return joints.flatMap((j): Drawable[] => {
    const c = project(toWorld(jointPoint(sk, j), false, distance)).s
    return [
      { kind: 'circle', c, r: 0.075 * SCALE * pulse, paint: 'strain', depth: 103, ring: true, opacity: 0.9 * k },
      { kind: 'circle', c, r: 0.032 * SCALE, paint: 'strain', depth: 103, opacity: 0.85 * k }
    ]
  })
}

/**
 * Траектории острия и рукояти: весь путь бледной линией, пройденная часть — ярко,
 * текущее положение — точкой. Путь считается один раз на сцену, поэтому не моргает.
 */
function pathsOverlay(scene: Scene, time: number, distance: number): Drawable[] {
  const p = scenePaths(scene)
  const n = pathProgress(p, time)
  const W = (v: Vec3) => project(toWorld(v, false, distance)).s
  const out: Drawable[] = []
  const draw = (pts: Vec3[], paint: Paint, w: number) => {
    const all = pts.map(W)
    out.push({ kind: 'polyline', pts: all, width: w, paint, depth: 98, opacity: 0.22 })
    if (n > 1) out.push({ kind: 'polyline', pts: all.slice(0, n), width: w, paint, depth: 99, opacity: 0.85 })
  }
  draw(p.tip, 'trail', 4)
  draw(p.hilt, 'trailHilt', 5)
  // Текущее положение
  const s = samplePose(scene, time)
  const sk = solveSkeleton(s.me, s.meLift)
  out.push({ kind: 'circle', c: W(sk.tip), r: 0.022 * SCALE, paint: 'trail', depth: 100 })
  out.push({ kind: 'circle', c: W(sk.hilt), r: 0.026 * SCALE, paint: 'trailHilt', depth: 100 })
  return out
}

export interface RenderResult {
  drawables: Drawable[]
  frame: number
}

/** Полный кадр сцены в момент time (секунды). trail — рисовать след острия */
export function renderScene(scene: Scene, time: number, trail = true, opts: RenderOpts = {}): RenderResult {
  const hasOpp = !!scene.frames[0].opp
  const distance = hasOpp ? (scene.distance ?? DEFAULT_DISTANCE) : 0
  const s = samplePose(scene, time)
  const out: Drawable[] = []

  // Земля и тени
  const g0 = project([-1.2, 0, 0]).s
  const g1 = project([distance + 1.2, 0, 0]).s
  out.push({ kind: 'line', pts: [g0, g1], width: 2, paint: 'ground', depth: -100 })
  const shadow = (x: number, z: number, isOpp: boolean) => {
    const p = project(toWorld([x, 0, z], isOpp, distance))
    out.push({ kind: 'ellipse', c: p.s, rx: 0.45 * SCALE, ry: 0.07 * SCALE, paint: 'shadow', depth: -99 })
  }
  shadow(s.me.pelvis[0], s.me.pelvis[2], false)
  if (s.opp) shadow(s.opp.pelvis[0], s.opp.pelvis[2], true)

  const meSk = solveSkeleton(s.me, s.meLift)
  const oppSk = s.opp ? solveSkeleton(s.opp, s.oppLift) : null

  const figs: Drawable[] = [
    ...figure(meSk, false, distance, { cloth: 'meCloth', clothFar: 'meClothFar' })
  ]
  if (oppSk) figs.push(...figure(oppSk, true, distance, { cloth: 'oppCloth', clothFar: 'oppClothFar' }))
  figs.sort((a, b) => a.depth - b.depth)
  out.push(...figs)
  if (opts.chain) out.push(...chainOverlay(scene, time, meSk, distance))
  if (opts.paths) out.push(...pathsOverlay(scene, time, distance))
  out.push(...strainOverlay(scene, time, meSk, distance, s.frame, s.sinceArrival))

  // След острия: позиции острия в недавнем прошлом (при траекториях не нужен)
  if (trail && !opts.paths) {
    const tails = (isOpp: boolean) => {
      const pts: Vec2[] = []
      for (let k = 0; k <= 14; k++) {
        const tk = time - k * 0.022
        if (tk < 0) break
        const sk = samplePose(scene, tk)
        const pose = isOpp ? sk.opp : sk.me
        if (!pose) return
        const lifts = isOpp ? sk.oppLift : sk.meLift
        pts.push(project(toWorld(solveSkeleton(pose, lifts).tip, isOpp, distance)).s)
      }
      for (let k = 0; k < pts.length - 1; k++) {
        const [a, b] = [pts[k], pts[k + 1]]
        if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.6) continue
        out.push({
          kind: 'line',
          pts: [a, b],
          width: Math.max(1, 7 * (1 - k / 14)),
          paint: isOpp ? 'trailOpp' : 'trail',
          depth: 100,
          opacity: 0.75 * (1 - k / 14)
        })
      }
    }
    tails(false)
    if (oppSk) tails(true)
  }

  // Связка и попадание
  const frame = scene.frames[s.frame]
  if (frame.bind && oppSk && s.sinceArrival >= 0) {
    const w = (p: Vec3) => toWorld(p, true, distance)
    const c = closestBetween(meSk.hilt, meSk.tip, w(oppSk.hilt), w(oppSk.tip))
    const p = project(c.p).s
    out.push({ kind: 'circle', c: p, r: 0.09 * SCALE, paint: 'bind', depth: 101, ring: true, opacity: 0.9 })
  }
  if (frame.hit && s.sinceArrival >= 0) {
    const who: boolean[] = frame.hit === 'both' ? [false, true] : [frame.hit === 'opp']
    for (const isOpp of who) {
      const sk = isOpp ? oppSk : meSk
      if (!sk) continue
      const p = project(toWorld(sk.tip, isOpp, distance)).s
      const k = Math.min(1, s.sinceArrival / 0.35)
      out.push({
        kind: 'circle',
        c: p,
        r: (0.05 + 0.1 * k) * SCALE,
        paint: 'hit',
        depth: 102,
        ring: true,
        opacity: 1 - k * 0.6
      })
      out.push({ kind: 'circle', c: p, r: 0.035 * SCALE, paint: 'hit', depth: 102 })
    }
  }

  return { drawables: out, frame: s.frame }
}

/** Насколько руки не дотягиваются до рукояти (для проверки поз) */
export function reachGap(pose: Parameters<typeof solveSkeleton>[0]) {
  const sk = solveSkeleton(pose)
  const dR = Math.hypot(...(sk.handR.map((v, i) => v - (sk.hilt[i] + (sk.pommel[i] - sk.hilt[i]) * (0.045 / 0.25))) as Vec3))
  const dL = Math.hypot(...(sk.handL.map((v, i) => v - (sk.hilt[i] + (sk.pommel[i] - sk.hilt[i]) * (0.19 / 0.25))) as Vec3))
  return Math.max(dR, dL)
}
