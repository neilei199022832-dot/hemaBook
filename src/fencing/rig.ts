import type { Pose, Vec3 } from './types'
import { DEG, add, cross, dot, len, mul, norm, rotateAround, solveTwoBone, sub } from './math'

/** Расстояние от оси рукояти до запястья (полкисти), метры */
const PALM = 0.05

/** Пропорции фигуры, метры */
export const BODY = {
  thigh: 0.46,
  shin: 0.46,
  hipHalf: 0.1,
  torso: 0.52,
  shoulderHalf: 0.19,
  upperArm: 0.31,
  forearm: 0.27,
  neck: 0.07,
  headR: 0.115,
  footY: 0.04,
  blade: 0.92,
  grip: 0.22,
  pommel: 0.03,
  crossHalf: 0.13
}

export interface Skeleton {
  pelvis: Vec3
  hipL: Vec3
  hipR: Vec3
  kneeL: Vec3
  kneeR: Vec3
  footL: Vec3
  footR: Vec3
  toeL: Vec3
  toeR: Vec3
  shoulderL: Vec3
  shoulderR: Vec3
  neck: Vec3
  head: Vec3
  face: Vec3
  elbowL: Vec3
  elbowR: Vec3
  /** Запястья: кисть обхватывает рукоять, запястье — на ширину ладони от её оси */
  wristL: Vec3
  wristR: Vec3
  handL: Vec3
  handR: Vec3
  hilt: Vec3
  tip: Vec3
  pommel: Vec3
  crossA: Vec3
  crossB: Vec3
  chest: Vec3
  spine: Vec3
  faceDir: Vec3
  dir: Vec3
  guardAxis: Vec3
}

/** Направление клинка по углам */
export function bladeDir(pitch: number, yaw: number): Vec3 {
  const p = pitch * DEG
  const y = yaw * DEG
  return [Math.cos(p) * Math.cos(y), Math.sin(p), Math.cos(p) * Math.sin(y)]
}

/**
 * Куда смотрит локоть.
 * Руки ниже плеч — локоть вниз и чуть вперёд-наружу. Руки на уровне головы — локти наружу
 * и вперёд, обрамляя голову. Если кисть заходит за середину тела (левая рука держит навершие
 * справа), локоть не может торчать в сторону: он уходит вперёд и вниз, перед корпусом.
 */
function elbowPole(shoulder: Vec3, hand: Vec3, outward: Vec3, forward: Vec3, chest: Vec3): Vec3 {
  const h = hand[1] - shoulder[1]
  const k = Math.min(1, Math.max(0, (h + 0.1) / 0.35))
  // Насколько кисть ушла на чужую сторону от середины корпуса
  const lateral = dot(sub(hand, chest), outward)
  const c = Math.min(1, Math.max(0, (0.06 - lateral) / 0.22))
  const low = add(add([0, -1, 0], mul(outward, 0.32 * (1 - c) + 0.08)), mul(forward, 0.2 + 0.25 * c))
  const high = add(add([0, -0.15 - 0.55 * c, 0], mul(outward, 1 - 0.75 * c)), mul(forward, 0.55 + 0.6 * c))
  return norm(add(mul(low, 1 - k), mul(high, k)))
}

/** Тело как препятствие для рук: эллиптический корпус и голова */
interface BodyVolume {
  pelvis: Vec3
  spine: Vec3
  right: Vec3
  fwd: Vec3
  head: Vec3
}

/**
 * Полуоси корпуса на высоте y от таза: талия уже груди. Видимый корпус — эти же размеры
 * (см. TORSO в render и stage), к ним добавляется толщина руки или рукояти.
 */
export const TORSO = { waistHalf: 0.13, chestHalf: 0.155, waistDepth: 0.1, chestDepth: 0.115 }
function torsoRadii(y: number, margin: number): [number, number] {
  const k = Math.min(1, Math.max(0, y / BODY.torso))
  return [
    TORSO.waistHalf + (TORSO.chestHalf - TORSO.waistHalf) * k + margin,
    TORSO.waistDepth + (TORSO.chestDepth - TORSO.waistDepth) * k + margin
  ]
}

/** Насколько точка заходит внутрь тела (0 — снаружи) с учётом толщины руки */
function penetration(p: Vec3, b: BodyVolume) {
  const local = sub(p, b.pelvis)
  const y = dot(local, b.spine)
  let pen = 0
  if (y > -0.12 && y < BODY.torso + 0.04) {
    const [ra, rb] = torsoRadii(y, 0.035)
    const x = dot(local, b.right) / ra
    const z = dot(local, b.fwd) / rb
    const q = x * x + z * z
    if (q < 1) pen = 1 - q
  }
  const rh = BODY.headR + 0.05
  const dh = len(sub(p, b.head))
  if (dh < rh) pen = Math.max(pen, (rh - dh) / rh)
  return pen
}

/** Сумма проникновений вдоль руки (от середины плеча до кисти) + штраф за локоть за спиной */
function armCost(shoulder: Vec3, elbow: Vec3, hand: Vec3, b: BodyVolume) {
  let c = Math.max(0, -dot(sub(elbow, shoulder), b.fwd) - 0.1) * 3
  for (const t of [0.45, 0.7, 1]) c += penetration(add(shoulder, mul(sub(elbow, shoulder), t)), b)
  for (const t of [0.25, 0.5, 0.75]) c += penetration(add(elbow, mul(sub(hand, elbow), t)), b)
  return c
}

/** Повороты локтя вокруг оси плечо–кисть, градусы: шаг мелкий, чтобы решение менялось плавно */
const SWIVEL: number[] = []
for (let a = -150; a <= 150; a += 5) SWIVEL.push(a)

/**
 * Рука двухзвенной IK, которая не проходит сквозь тело: локоть поворачивается вокруг оси
 * плечо–кисть (как в реальном суставе), пока рука не выйдет из корпуса и головы.
 * Из допустимых положений выбирается ближайшее к естественному (pole): так локоть не
 * «перескакивает» между кадрами анимации.
 */
function solveArm(shoulder: Vec3, target: Vec3, pole: Vec3, b: BodyVolume) {
  const axis = norm(sub(target, shoulder))
  const at = (a: number) => {
    const p = a === 0 ? pole : rotateAround(pole, axis, a * DEG)
    const r = solveTwoBone(shoulder, target, BODY.upperArm, BODY.forearm, p)
    const pen = armCost(shoulder, r.joint, r.end, b)
    return { r, pen, cost: pen * 4 + (a / 180) ** 2 }
  }
  const base = at(0)
  if (base.pen === 0) return base.r
  // Спуск от естественного положения к ближайшему свободному: решение меняется плавно
  // от кадра к кадру и не перескакивает на другую сторону
  let best = { a: 0, ...base }
  for (const dir of [1, -1]) {
    let prev = base
    for (let a = 5 * dir; Math.abs(a) <= 150; a += 5 * dir) {
      const cur = at(a)
      if (cur.cost > prev.cost + 1e-9 && prev.pen === 0) break
      if (cur.cost < best.cost) best = { a, ...cur }
      if (cur.pen === 0) break
      prev = cur
    }
  }
  return best.r
}

/**
 * Плечевой пояс подвижен: плечо приподнимается, когда рука поднята, выдвигается за
 * вытянутой рукой и вперёд, когда рука тянется через корпус.
 */
function shoulderOffset(shoulder: Vec3, target: Vec3, outward: Vec3, facing: Vec3): Vec3 {
  const r = sub(target, shoulder)
  const reach = len(r)
  const elevate = Math.min(1, Math.max(0, r[1] / 0.45)) * 0.05
  const protract = Math.min(0.07, Math.max(0, reach - BODY.upperArm - BODY.forearm + 0.12) * 0.6)
  const across = Math.min(1, Math.max(0, -dot(r, outward) / 0.3)) * 0.05
  return add(add([0, elevate, 0], mul(norm(r), protract)), mul(facing, across))
}

/**
 * Рукоять и кисти не должны оказываться внутри корпуса или головы. Если поза или промежуточный
 * кадр анимации туда заводит, меч сдвигается на минимальное расстояние — вперёд, вверх или в сторону.
 */
function clearGrip(hilt: Vec3, dir: Vec3, b: BodyVolume): Vec3 {
  const ks = [0, 0.045, 0.12, 0.19, 0.25]
  // Из головы — вперёд и чуть вверх (перед лицом), из корпуса — вперёд, от живота
  const headDir = norm(add(b.fwd, [0, 0.35, 0]))
  let h = hilt
  for (let iter = 0; iter < 3; iter++) {
    let dz = 0
    let dh = 0
    for (const k of ks) {
      const p = add(h, mul(dir, -k))
      dz = Math.max(dz, torsoExit(p, b))
      dh = Math.max(dh, sphereExit(sub(p, b.head), headDir, BODY.headR + 0.06))
    }
    if (dz < 1e-4 && dh < 1e-4) break
    h = add(add(h, mul(b.fwd, dz)), mul(headDir, dh))
  }
  return h
}

/**
 * На сколько сдвинуть точку вперёд, чтобы она вышла из корпуса (0 — уже снаружи).
 * Сдвиг непрерывно зависит от положения точки — меч не дёргается в анимации.
 */
function torsoExit(p: Vec3, b: BodyVolume) {
  const local = sub(p, b.pelvis)
  const y = dot(local, b.spine)
  if (y < -0.15 || y > BODY.torso + 0.04) return 0
  const [ra, rb] = torsoRadii(y, 0.045)
  const x = dot(local, b.right) / ra
  if (Math.abs(x) >= 1) return 0
  const surface = rb * Math.sqrt(1 - x * x)
  const z = dot(local, b.fwd)
  return z < surface ? surface - z : 0
}

/** Сдвиг вдоль u, выводящий точку p (относительно центра сферы) за радиус R */
function sphereExit(p: Vec3, u: Vec3, R: number) {
  const pp = dot(p, p)
  if (pp >= R * R) return 0
  const pu = dot(p, u)
  return -pu + Math.sqrt(pu * pu - pp + R * R)
}

/** Направление носка: передняя стопа почти вперёд, задняя развёрнута наружу */
function toeDir(self: Vec3, other: Vec3, outwardSign: number): Vec3 {
  const w = Math.min(1, Math.max(0, (self[0] - other[0]) / 0.3 * 0.5 + 0.5))
  const angle = (55 + (10 - 55) * w) * DEG
  return [Math.cos(angle), 0, outwardSign * Math.sin(angle)]
}

/** Поднимает стопу при шаге: lift — высота подъёма каждой стопы */
export function solveSkeleton(pose: Pose, lift: [number, number] = [0, 0]): Skeleton {
  const B = BODY
  const up: Vec3 = [0, 1, 0]
  const t = pose.torsoYaw * DEG
  const facing: Vec3 = [Math.cos(t), 0, Math.sin(t)]
  const right: Vec3 = [-Math.sin(t), 0, Math.cos(t)]
  // Таз поворачивается вдвое меньше, чем плечи
  const th = t * 0.5
  const hipRight: Vec3 = [-Math.sin(th), 0, Math.cos(th)]

  const pelvis = pose.pelvis
  const lean = pose.lean * DEG
  const spine = norm(add(mul(up, Math.cos(lean)), mul(facing, Math.sin(lean))))
  const chest = add(pelvis, mul(spine, B.torso))
  const shoulderL = add(chest, mul(right, -B.shoulderHalf))
  const shoulderR = add(chest, mul(right, B.shoulderHalf))
  const neck = add(chest, mul(spine, B.neck))

  // Голова смотрит туда, где меч/противник — немного за корпусом
  const head = add(neck, mul(spine, B.headR + 0.02))
  const faceDir: Vec3 = norm([1, 0, Math.sin(t) * 0.3])
  const face = add(head, mul(faceDir, B.headR * 0.95))

  // Ноги
  const hipL = add(pelvis, mul(hipRight, -B.hipHalf))
  const hipR = add(pelvis, mul(hipRight, B.hipHalf))
  const footL: Vec3 = [pose.lf[0], B.footY + lift[0], pose.lf[1]]
  const footR: Vec3 = [pose.rf[0], B.footY + lift[1], pose.rf[1]]
  // Носки по стойке, колени — по направлению носков
  const toeDirL = toeDir(footL, footR, -1)
  const toeDirR = toeDir(footR, footL, 1)
  const legL = solveTwoBone(hipL, footL, B.thigh, B.shin, add(toeDirL, [0.3, 0, 0]))
  const legR = solveTwoBone(hipR, footR, B.thigh, B.shin, add(toeDirR, [0.3, 0, 0]))
  const toeL = add(legL.end, add(mul(toeDirL, 0.15), [0, -0.02, 0]))
  const toeR = add(legR.end, add(mul(toeDirR, 0.15), [0, -0.02, 0]))

  // Меч
  const dir = bladeDir(pose.pitch, pose.yaw)
  const yawRad = pose.yaw * DEG
  // Нормаль к вертикальной плоскости удара. Лезвия (и гарда) лежат в плоскости удара —
  // режущая кромка ведёт. roll 90 — плоскость удара горизонтальна (Zwerchhau, Mittelhau)
  const planeNormal: Vec3 = [-Math.sin(yawRad), 0, Math.cos(yawRad)]
  let guardAxis: Vec3 = norm(cross(dir, planeNormal))
  if (pose.roll) guardAxis = rotateAround(guardAxis, dir, pose.roll * DEG)
  const fwd = norm(cross(right, spine))
  const volume: BodyVolume = { pelvis, spine, right, fwd: dot(fwd, facing) < 0 ? mul(fwd, -1) : fwd, head }
  const hilt = clearGrip(pose.hilt, dir, volume)
  const tip = add(hilt, mul(dir, B.blade))
  const pommel = add(hilt, mul(dir, -(B.grip + B.pommel)))
  const crossA = add(hilt, mul(guardAxis, B.crossHalf))
  const crossB = add(hilt, mul(guardAxis, -B.crossHalf))

  // Хват: правая у гарды, левая у навершия
  const handTargetR = add(hilt, mul(dir, -0.045))
  const handTargetL = add(hilt, mul(dir, -0.19))
  const shR = add(shoulderR, shoulderOffset(shoulderR, handTargetR, right, facing))
  const shL = add(shoulderL, shoulderOffset(shoulderL, handTargetL, mul(right, -1), facing))
  // Сначала рука тянется к точке хвата, затем цель смещается на запястье: оно лежит
  // на ширину ладони от оси рукояти, со стороны локтя
  const wristOf = (hand: Vec3, elbow: Vec3): Vec3 => {
    const f = sub(elbow, hand)
    const perp = sub(f, mul(dir, dot(f, dir)))
    const l = len(perp)
    return l < 1e-4 ? hand : add(hand, mul(perp, PALM / l))
  }
  const solveHand = (sh: Vec3, hand: Vec3, outward: Vec3) => {
    const pole = elbowPole(sh, hand, outward, facing, chest)
    const first = solveArm(sh, hand, pole, volume)
    const wrist = wristOf(hand, first.joint)
    const arm = solveArm(sh, wrist, pole, volume)
    return { joint: arm.joint, wrist: arm.end, hand: add(arm.end, sub(hand, wrist)) }
  }
  const armR = solveHand(shR, handTargetR, right)
  const armL = solveHand(shL, handTargetL, mul(right, -1))

  return {
    pelvis,
    hipL,
    hipR,
    kneeL: legL.joint,
    kneeR: legR.joint,
    footL: legL.end,
    footR: legR.end,
    toeL,
    toeR,
    shoulderL: shL,
    shoulderR: shR,
    neck,
    head,
    face,
    elbowL: armL.joint,
    elbowR: armR.joint,
    wristL: armL.wrist,
    wristR: armR.wrist,
    // Кисти рисуем там, где они реально достают; при недотягивании — рука вытянута к мечу
    handL: armL.hand,
    handR: armR.hand,
    hilt,
    tip,
    pommel,
    crossA,
    crossB,
    chest,
    spine,
    faceDir,
    dir,
    guardAxis
  }
}
