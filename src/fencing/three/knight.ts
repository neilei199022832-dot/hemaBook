import * as THREE from 'three'
import type { Vec3 } from '../types'
import { BODY, TORSO, type Skeleton } from '../rig'

/**
 * Детализированный рыцарь для 3D-режима: латы второй половины XV века поверх стёганки
 * и котта в цвете бойца. Все детали ставятся по тому же скелету, что и в SVG, —
 * поэтому анимации, эмулятор и связки работают без изменений.
 *
 * Части: салад с бувигером и плюмажем, горжет, котта (корпус и подол), пояс,
 * наплечники, наручи, налокотники с крыльями, латные рукавицы вокруг рукояти,
 * набедренники, наколенники с крыльями, поножи с икрой, ламинарные сабатоны, меч.
 */

const UP = new THREE.Vector3(0, 1, 0)
const tmpV = new THREE.Vector3()
const tmpM = new THREE.Matrix4()

// ── Материалы ────────────────────────────────────────────────────────
export function createKnightMaterials() {
  return {
    steel: new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.92, roughness: 0.28 }),
    steelEdge: new THREE.MeshStandardMaterial({ color: 0xaeb5bf, metalness: 0.92, roughness: 0.35 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.75, roughness: 0.45 }),
    blade: new THREE.MeshStandardMaterial({ color: 0xe8ebef, metalness: 1, roughness: 0.14, flatShading: true }),
    hilt: new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.85, roughness: 0.35 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x4a2e17, metalness: 0, roughness: 0.85 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb8913a, metalness: 0.9, roughness: 0.35 }),
    padding: new THREE.MeshStandardMaterial({ color: 0xd9cfbd, metalness: 0, roughness: 0.95 })
  }
}
export type KnightMaterials = ReturnType<typeof createKnightMaterials>

/** Ткань в цвете бойца (котта, подол, плюмаж) */
export const clothMaterial = (color: number) =>
  new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.85, side: THREE.DoubleSide })

// ── Геометрии (общие для обоих бойцов) ──────────────────────────────

/** Конус единичной длины вдоль +Y от 0 до 1: r0 — радиус в начале, r1 — в конце */
const along = (r0: number, r1: number, radial = 20, open = false) =>
  new THREE.CylinderGeometry(r1, r0, 1, radial, 1, open).translate(0, 0.5, 0)

/** Тело вращения по профилю [радиус, высота], высота 0…1 */
const lathe = (profile: [number, number][], segments = 28) =>
  new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    segments
  )

/** Клинок ромбического сечения с долом-гранью, сужается к острию; ось — +Y */
function bladeGeometry() {
  const L = BODY.blade
  const rows = [
    [0, 0.024, 0.0055],
    [0.08, 0.023, 0.0052],
    [0.5, 0.019, 0.0045],
    [0.82, 0.014, 0.0038],
    [0.95, 0.006, 0.0025],
    [1, 0, 0]
  ]
  const pos: number[] = []
  // Четыре грани: правое лезвие спереди/сзади, левое спереди/сзади
  const ring = (w: number, t: number, y: number) => [
    [w, y, 0],
    [0, y, t],
    [-w, y, 0],
    [0, y, -t]
  ]
  for (let i = 0; i < rows.length - 1; i++) {
    const a = ring(rows[i][1], rows[i][2], rows[i][0] * L)
    const b = ring(rows[i + 1][1], rows[i + 1][2], rows[i + 1][0] * L)
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4
      pos.push(...a[k], ...b[k], ...b[k2], ...a[k], ...b[k2], ...a[k2])
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

/** Стёжка котты: вертикальные рельефные полосы по окружности (радиус слегка «волнится») */
function quilt(g: THREE.BufferGeometry, ribs: number, depth: number) {
  const pos = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const r = Math.hypot(x, z)
    if (r < 1e-4) continue
    const k = 1 + depth * Math.cos(Math.atan2(z, x) * ribs)
    pos.setX(i, x * k)
    pos.setZ(i, z * k)
  }
  pos.needsUpdate = true
  g.computeVertexNormals()
  return g
}

export function createKnightGeometries() {
  // Котта на кирасе: талия уже, грудь шире и выпуклее, плечевой скат
  const torso = lathe([
    [0.92, 0],
    [0.95, 0.1],
    [1.0, 0.28],
    [1.1, 0.5],
    [1.2, 0.7],
    [1.24, 0.82],
    [1.16, 0.91],
    [0.9, 0.97],
    [0.55, 1.0],
    [0.001, 1.01]
  ], 72)
  quilt(torso, 18, 0.018)
  const hips = lathe([
    [0.001, -0.1],
    [0.9, -0.08],
    [1.0, 0.1],
    [0.97, 0.5],
    [0.92, 1]
  ])
  // Подол котты: расширяется книзу, открыт снизу
  const skirt = quilt(new THREE.CylinderGeometry(1, 1.14, 1, 72, 1, true).translate(0, -0.5, 0), 18, 0.02)
  const belt = new THREE.TorusGeometry(1, 0.11, 8, 28).rotateX(Math.PI / 2)
  const buckle = new THREE.BoxGeometry(0.035, 0.03, 0.01)

  // Горжет: воротник из стали между кирасой и шлемом
  const gorget = lathe([
    [1.0, 0],
    [0.92, 0.35],
    [0.72, 0.75],
    [0.68, 1]
  ])

  // Наплечник — купол над плечом и лама под ним
  const pauldron = new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)
  const pauldronLame = along(1, 0.94, 22, true)

  // Руки: наручи сужаются к запястью
  const rerebrace = along(0.05, 0.044)
  const vambrace = along(0.043, 0.035)
  const couter = new THREE.SphereGeometry(1, 18, 12)
  const wing = new THREE.CylinderGeometry(1, 1, 1, 22)
  // Раструб рукавицы: от запястья расширяется к локтю
  const cuff = along(0.04, 0.056, 20, true)
  // Кулак, обхвативший рукоять: капсула поперёк рукояти + костяшки
  const fist = new THREE.CapsuleGeometry(0.031, 0.04, 6, 14)
  const knuckles = new THREE.BoxGeometry(0.05, 0.085, 0.014)

  // Ноги
  const thigh = along(0.085, 0.064)
  const cuisse = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true, -Math.PI / 2, Math.PI).translate(0, 0.5, 0)
  // Поножи с икрой: профиль от колена (0) к лодыжке (1)
  const greave = lathe([
    [0.049, 0],
    [0.056, 0.18],
    [0.058, 0.32],
    [0.052, 0.55],
    [0.042, 0.82],
    [0.04, 1]
  ])
  const poleyn = new THREE.SphereGeometry(1, 18, 12)

  // Сабатон: пластины-ламы от подъёма к носку и острый носок
  const lame = new THREE.BoxGeometry(1, 1, 1)
  const toeCap = new THREE.ConeGeometry(0.038, 0.07, 14).rotateX(Math.PI / 2)

  // Шлем-салад: купол, хвост, бувигер, смотровая щель, гребень
  const dome = new THREE.SphereGeometry(1, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62)
  const tail = new THREE.CylinderGeometry(1, 1.28, 1, 28, 1, true, Math.PI * 1.5 - 1.45, 2.9).translate(0, -0.5, 0)
  const bevor = new THREE.SphereGeometry(1, 22, 12, Math.PI - 1.2, 2.4, Math.PI * 0.42, Math.PI * 0.42)
  // Смотровая щель — тёмная дуга по лбу шлема
  const slit = new THREE.TorusGeometry(1, 0.05, 6, 24, 1.7).rotateX(Math.PI / 2).rotateY(0.85)
  const comb = new THREE.TorusGeometry(0.132, 0.006, 6, 24, Math.PI * 0.9).rotateZ(Math.PI * 0.08)
  const plumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.01, 0.12, 0),
    new THREE.Vector3(-0.1, 0.14, 0),
    new THREE.Vector3(-0.2, 0.08, 0),
    new THREE.Vector3(-0.27, -0.02, 0)
  ])
  const plume = new THREE.TubeGeometry(plumeCurve, 20, 0.024, 8, false)

  // Меч
  const blade = bladeGeometry()
  const crossguard = new THREE.CylinderGeometry(0.009, 0.012, BODY.crossHalf * 2, 12).rotateZ(Math.PI / 2)
  const crossEnd = new THREE.SphereGeometry(0.017, 12, 8)
  const ricasso = new THREE.BoxGeometry(0.03, 0.03, 0.02)
  const grip = along(0.016, 0.0145, 14).rotateX(Math.PI).translate(0, 0, 0) // от гарды вниз к навершию
  grip.scale(1, BODY.grip, 1)
  const pommel = new THREE.CylinderGeometry(0.036, 0.036, 0.026, 24).rotateX(Math.PI / 2)
  const pommelBoss = new THREE.SphereGeometry(0.014, 12, 8)

  return {
    torso,
    hips,
    skirt,
    belt,
    buckle,
    gorget,
    pauldron,
    pauldronLame,
    rerebrace,
    vambrace,
    couter,
    wing,
    cuff,
    fist,
    knuckles,
    thigh,
    cuisse,
    greave,
    poleyn,
    lame,
    toeCap,
    dome,
    tail,
    bevor,
    slit,
    comb,
    plume,
    blade,
    crossguard,
    crossEnd,
    ricasso,
    grip,
    pommel,
    pommelBoss,
    neck: along(0.05, 0.05)
  }
}
export type KnightGeometries = ReturnType<typeof createKnightGeometries>

// ── Размещение ───────────────────────────────────────────────────────

/** Ось +Y объекта — от a к b; side задаёт поворот вокруг этой оси (ось +X). Длина — масштаб по Y */
function placeAlong(obj: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, side?: THREE.Vector3, scaleLen = true) {
  tmpV.subVectors(b, a)
  const len = Math.max(tmpV.length(), 1e-4)
  const y = tmpV.clone().normalize()
  if (side) {
    const x = side.clone().addScaledVector(y, -side.dot(y))
    if (x.lengthSq() > 1e-8) {
      x.normalize()
      const z = new THREE.Vector3().crossVectors(x, y)
      tmpM.makeBasis(x, y, z)
      obj.quaternion.setFromRotationMatrix(tmpM)
    } else obj.quaternion.setFromUnitVectors(UP, y)
  } else obj.quaternion.setFromUnitVectors(UP, y)
  obj.position.copy(a)
  if (scaleLen) obj.scale.y = len
  return len
}

/** Ориентация по осям x и y (z достраивается) */
function placeBasis(obj: THREE.Object3D, x: THREE.Vector3, y: THREE.Vector3, origin: THREE.Vector3) {
  const yy = y.clone().normalize()
  const zz = new THREE.Vector3().crossVectors(x, yy).normalize()
  const xx = new THREE.Vector3().crossVectors(yy, zz)
  tmpM.makeBasis(xx, yy, zz)
  obj.quaternion.setFromRotationMatrix(tmpM)
  obj.position.copy(origin)
}

// ── Рыцарь ───────────────────────────────────────────────────────────
export class Knight {
  readonly root = new THREE.Group()
  private p: Record<string, THREE.Object3D> = {}
  private head = new THREE.Group()
  private sword = new THREE.Group()

  constructor(G: KnightGeometries, M: KnightMaterials, cloth: THREE.Material) {
    const mesh = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = this.root) => {
      const m = new THREE.Mesh(geo, mat)
      m.castShadow = true
      m.receiveShadow = true
      parent.add(m)
      this.p[name] = m
      return m
    }
    const group = (name: string, parent: THREE.Object3D = this.root) => {
      const g = new THREE.Group()
      parent.add(g)
      this.p[name] = g
      return g
    }

    // Корпус
    mesh('torso', G.torso, cloth)
    mesh('hips', G.hips, cloth)
    mesh('skirt', G.skirt, cloth)
    mesh('belt', G.belt, M.leather)
    mesh('buckle', G.buckle, M.brass)
    mesh('gorget', G.gorget, M.steel)
    mesh('neck', G.neck, M.padding)

    for (const s of ['L', 'R']) {
      // Руки
      mesh('pauldron' + s, G.pauldron, M.steel)
      mesh('pauldronLame' + s, G.pauldronLame, M.steelEdge)
      mesh('upper' + s, G.rerebrace, M.steel)
      mesh('fore' + s, G.vambrace, M.steel)
      mesh('couter' + s, G.couter, M.steel)
      mesh('cwing' + s, G.wing, M.steelEdge)
      mesh('cuff' + s, G.cuff, M.steelDark)
      mesh('fist' + s, G.fist, M.steelDark)
      mesh('knuckles' + s, G.knuckles, M.steel)
      // Ноги
      mesh('thigh' + s, G.thigh, cloth)
      mesh('cuisse' + s, G.cuisse, M.steel)
      mesh('greave' + s, G.greave, M.steel)
      mesh('poleyn' + s, G.poleyn, M.steel)
      mesh('pwing' + s, G.wing, M.steelEdge)
      const foot = group('foot' + s)
      for (let i = 0; i < 4; i++) {
        const l = mesh(`lame${s}${i}`, G.lame, i % 2 ? M.steelEdge : M.steel, foot)
        // Ламы от подъёма (выше) к носку (ниже), с нахлёстом
        const h = 0.06 - i * 0.008
        l.scale.set(0.085 - i * 0.006, h, 0.05)
        l.position.set(0, h / 2, 0.02 + i * 0.04)
      }
      const toe = mesh('toe' + s, G.toeCap, M.steel, foot)
      toe.position.set(0, 0.018, 0.18)
    }

    // Голова: салад, бувигер, щель, гребень, плюмаж
    this.root.add(this.head)
    const r = BODY.headR + 0.01
    const dome = mesh('dome', G.dome, M.steel, this.head)
    dome.scale.set(r * 1.08, r, r)
    const tail = mesh('tail', G.tail, M.steel, this.head)
    tail.scale.set(r * 1.05, 0.07, r)
    tail.position.set(-0.012, r * Math.cos(Math.PI * 0.62) + 0.002, 0)
    const bevor = mesh('bevor', G.bevor, M.steel, this.head)
    bevor.scale.set(r * 1.02, r * 1.05, r * 0.98)
    bevor.position.set(0.012, -0.02, 0)
    const slit = mesh('slit', G.slit, M.steelDark, this.head)
    slit.scale.set(r * 1.07, r * 1.07, r * 1.07)
    slit.position.set(0, 0.004, 0)
    const comb = mesh('comb', G.comb, M.steelEdge, this.head)
    comb.position.set(0, 0.008, 0)
    mesh('plume', G.plume, cloth, this.head)

    // Меч: ось +Y — к острию, ось X — вдоль гарды
    this.root.add(this.sword)
    mesh('blade', G.blade, M.blade, this.sword)
    mesh('ricasso', G.ricasso, M.hilt, this.sword).position.set(0, 0.012, 0)
    mesh('cross', G.crossguard, M.hilt, this.sword)
    mesh('crossA', G.crossEnd, M.hilt, this.sword).position.set(BODY.crossHalf, 0, 0)
    mesh('crossB', G.crossEnd, M.hilt, this.sword).position.set(-BODY.crossHalf, 0, 0)
    mesh('grip', G.grip, M.leather, this.sword)
    mesh('pommel', G.pommel, M.hilt, this.sword).position.set(0, -(BODY.grip + BODY.pommel * 0.6), 0)
    const boss = mesh('boss', G.pommelBoss, M.hilt, this.sword)
    boss.scale.set(1, 1, 1.4)
    boss.position.set(0, -(BODY.grip + BODY.pommel * 0.6), 0)
  }

  update(sk: Skeleton, W: (p: Vec3) => THREE.Vector3, D: (p: Vec3) => THREE.Vector3) {
    const P = this.p
    const right = W(sk.shoulderR).sub(W(sk.shoulderL)).normalize()
    const spine = D(sk.spine)
    const fwd = new THREE.Vector3().crossVectors(right, spine).normalize()
    const face = D(sk.faceDir)
    if (fwd.dot(face) < 0) fwd.negate()
    const pelvis = W(sk.pelvis)
    const chest = W(sk.chest)
    const center = pelvis.clone().lerp(chest, 0.5)

    // ── Корпус ──
    const waist = pelvis.clone().addScaledVector(spine, 0.04)
    placeBasis(P.torso, right, spine, waist)
    P.torso.scale.set(TORSO.waistHalf + 0.012, chest.distanceTo(waist) + 0.03, TORSO.waistDepth + 0.012)
    placeBasis(P.hips, right, spine, pelvis.clone().addScaledVector(spine, -0.05))
    P.hips.scale.set(TORSO.waistHalf + 0.01, 0.1, TORSO.waistDepth + 0.015)
    const beltC = pelvis.clone().addScaledVector(spine, 0.06)
    placeBasis(P.belt, right, spine, beltC)
    P.belt.scale.set(TORSO.waistHalf + 0.02, 0.16, TORSO.waistDepth + 0.02)
    placeBasis(P.buckle, right, spine, beltC.clone().addScaledVector(fwd, TORSO.waistDepth + 0.03))

    // Подол: от пояса до середины бёдер, наклоняется вслед за ногами
    const knees = W(sk.kneeL).add(W(sk.kneeR)).multiplyScalar(0.5)
    const hipsMid = W(sk.hipL).add(W(sk.hipR)).multiplyScalar(0.5)
    const skirtDir = knees.clone().sub(hipsMid).normalize()
    const skirtTop = pelvis.clone().addScaledVector(spine, 0.03)
    placeBasis(P.skirt, right, skirtDir.clone().negate(), skirtTop)
    const spread = W(sk.kneeL).distanceTo(W(sk.kneeR))
    P.skirt.scale.set(TORSO.waistHalf + 0.025 + spread * 0.1, 0.22, TORSO.waistDepth + 0.045)

    // Горжет и шея
    const neckBase = chest.clone().addScaledVector(spine, -0.015)
    placeBasis(P.gorget, right, spine, neckBase)
    P.gorget.scale.set(0.118, 0.1, 0.108)
    placeAlong(P.neck, chest, W(sk.head))
    P.neck.scale.x = P.neck.scale.z = 1

    // Голова
    placeBasis(this.head, face, spine, W(sk.head))

    // ── Руки ──
    for (const s of ['L', 'R'] as const) {
      const out = s === 'R' ? right.clone() : right.clone().negate()
      const sh = W(s === 'L' ? sk.shoulderL : sk.shoulderR)
      const el = W(s === 'L' ? sk.elbowL : sk.elbowR)
      const wr = W(s === 'L' ? sk.wristL : sk.wristR)
      const hd = W(s === 'L' ? sk.handL : sk.handR)

      // Наплечник: купол смотрит вверх-наружу, лама обхватывает верх плеча
      const capUp = spine.clone().multiplyScalar(0.75).addScaledVector(out, 0.65).normalize()
      placeBasis(P['pauldron' + s], fwd, capUp, sh.clone().addScaledVector(capUp, 0.012))
      P['pauldron' + s].scale.set(0.085, 0.072, 0.095)
      const upperDir = el.clone().sub(sh).normalize()
      placeAlong(P['pauldronLame' + s], sh.clone().addScaledVector(upperDir, 0.03), sh.clone().addScaledVector(upperDir, 0.1), fwd)
      P['pauldronLame' + s].scale.x = P['pauldronLame' + s].scale.z = 0.064

      placeAlong(P['upper' + s], sh, el, fwd)
      placeAlong(P['fore' + s], el, wr, fwd)

      // Налокотник: чашка снаружи сгиба, крыло — на внешней стороне руки
      const u = sh.clone().sub(el).normalize()
      const f = wr.clone().sub(el).normalize()
      const bendOut = u.clone().add(f).negate()
      if (bendOut.lengthSq() < 1e-4) bendOut.copy(out)
      bendOut.normalize()
      let n = new THREE.Vector3().crossVectors(u, f)
      if (n.lengthSq() < 1e-6) n = out.clone()
      n.normalize()
      if (n.dot(el.clone().sub(center)) < 0) n.negate()
      P['couter' + s].position.copy(el).addScaledVector(bendOut, 0.008)
      P['couter' + s].scale.setScalar(0.052)
      const wing = P['cwing' + s]
      wing.position.copy(el).addScaledVector(n, 0.04).addScaledVector(bendOut, 0.006)
      wing.quaternion.setFromUnitVectors(UP, n)
      wing.scale.set(0.058, 0.007, 0.058)

      // Рукавица: раструб от запястья к локтю, кулак поперёк рукояти
      placeAlong(P['cuff' + s], wr, wr.clone().addScaledVector(f, 0.085), fwd)
      P['cuff' + s].scale.x = P['cuff' + s].scale.z = 1
      const grip = D(sk.dir)
      const toWrist = wr.clone().sub(hd)
      // Кулак: ось капсулы — вдоль рукояти, центр чуть сдвинут к запястью
      const fistC = hd.clone().addScaledVector(toWrist, 0.3)
      placeBasis(P['fist' + s], toWrist.clone().normalize(), grip, fistC)
      // Костяшки — с противоположной от запястья стороны кулака, по тыльной стороне
      const back = new THREE.Vector3().crossVectors(grip, toWrist).normalize()
      if (back.dot(out) < 0) back.negate()
      placeBasis(P['knuckles' + s], toWrist.clone().normalize(), grip, fistC.clone().addScaledVector(back, 0.022))
    }

    // ── Ноги ──
    for (const s of ['L', 'R'] as const) {
      const hip = W(s === 'L' ? sk.hipL : sk.hipR)
      const kn = W(s === 'L' ? sk.kneeL : sk.kneeR)
      const ft = W(s === 'L' ? sk.footL : sk.footR)
      const toe = W(s === 'L' ? sk.toeL : sk.toeR)
      const out = s === 'R' ? right.clone() : right.clone().negate()
      // Колено «смотрит» наружу сгиба
      const a = hip.clone().sub(kn).normalize()
      const b = ft.clone().sub(kn).normalize()
      const kneeOut = a.clone().add(b).negate()
      const kneeFront = kneeOut.lengthSq() > 1e-4 ? kneeOut.normalize() : fwd.clone()
      const lateral = new THREE.Vector3().crossVectors(a, b)
      if (lateral.lengthSq() < 1e-6) lateral.copy(out)
      lateral.normalize()
      if (lateral.dot(out) < 0) lateral.negate()

      placeAlong(P['thigh' + s], hip, kn, lateral)
      // Набедренник — полуцилиндр спереди бедра
      // Ось X — вправо у обеих ног, тогда открытая сторона полуцилиндра смотрит вперёд
      placeAlong(P['cuisse' + s], hip.clone().lerp(kn, 0.3), kn, right)
      P['cuisse' + s].scale.x = 0.072
      P['cuisse' + s].scale.z = 0.076
      placeAlong(P['greave' + s], kn, ft, lateral)

      placeBasis(P['poleyn' + s], lateral, a.clone().sub(b).normalize(), kn.clone().addScaledVector(kneeFront, 0.022))
      P['poleyn' + s].scale.set(0.062, 0.066, 0.058)
      const w = P['pwing' + s]
      w.position.copy(kn).addScaledVector(lateral, 0.05).addScaledVector(kneeFront, 0.01)
      w.quaternion.setFromUnitVectors(UP, lateral)
      w.scale.set(0.05, 0.007, 0.05)

      // Сабатон: локальная Z — к носку, X — наружу
      const foot = P['foot' + s]
      const toeDir = toe.clone().sub(ft)
      toeDir.y = 0
      toeDir.normalize()
      const sideDir = new THREE.Vector3().crossVectors(UP, toeDir)
      tmpM.makeBasis(sideDir, UP, toeDir)
      foot.quaternion.setFromRotationMatrix(tmpM)
      foot.position.set(ft.x, Math.max(0, ft.y - BODY.footY), ft.z).addScaledVector(toeDir, -0.05)
    }

    // ── Меч ──
    placeBasis(this.sword, D(sk.guardAxis), D(sk.dir), W(sk.hilt))
  }

  dispose() {
    this.root.removeFromParent()
  }
}
