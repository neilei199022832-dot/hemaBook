import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { RenderOpts, Scene, Vec3 } from '../types'
import { jointPoint } from '../render'
import { pathProgress, scenePaths } from '../paths'
import { BODY, solveSkeleton, type Skeleton } from '../rig'
import { samplePose } from '../timeline'
import { chainAt, type ChainPart } from '../chain'
import { add, mul } from '../math'

/**
 * 3D-сцена поединка. Позы берутся из того же движка, что и SVG (solveSkeleton),
 * поэтому все анимации, подписи и эмулятор работают без изменений.
 * Система координат совпадает с three.js: x — к противнику, y — вверх, z — вправо.
 */

const DEFAULT_DISTANCE = 2.2
const UP = new THREE.Vector3(0, 1, 0)

// ── Материалы ────────────────────────────────────────────────────────
function createMaterials() {
  return {
    steel: new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.9, roughness: 0.3 }),
    steelDark: new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.75, roughness: 0.45 }),
    blade: new THREE.MeshStandardMaterial({ color: 0xe8ebef, metalness: 1, roughness: 0.16 }),
    hilt: new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.85, roughness: 0.35 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x4a2e17, metalness: 0, roughness: 0.85 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0, roughness: 0.85, side: THREE.DoubleSide }),
    blue: new THREE.MeshStandardMaterial({ color: 0x3b5b8a, metalness: 0, roughness: 0.85, side: THREE.DoubleSide }),
    trailRed: new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.55, depthWrite: false }),
    chain: new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false }),
    trailGrey: new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45, depthWrite: false }),
    trailHilt: new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.7, depthWrite: false }),
    strain: new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false }),
    hit: new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, depthTest: false }),
    bind: new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, depthTest: false })
  }
}
type Materials = ReturnType<typeof createMaterials>

// ── Геометрии (общие для обоих бойцов) ──────────────────────────────
function createGeometries() {
  /** Цилиндр длиной 1: r — радиус у начала (−Y), r2 — у конца (+Y) */
  const unitCyl = (r: number, r2 = r) => new THREE.CylinderGeometry(r2, r, 1, 18)

  // Клинок: сужается к острию, в плоскости XY, ось клинка — +Y
  const L = BODY.blade
  const shape = new THREE.Shape()
  shape.moveTo(-0.024, 0)
  shape.lineTo(0.024, 0)
  shape.lineTo(0.017, L * 0.82)
  shape.lineTo(0, L)
  shape.lineTo(-0.017, L * 0.82)
  shape.closePath()
  const blade = new THREE.ExtrudeGeometry(shape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1
  })
  blade.translate(0, 0, -0.002)

  const crossguard = new THREE.CylinderGeometry(0.012, 0.012, BODY.crossHalf * 2, 12)
  crossguard.rotateZ(Math.PI / 2) // вдоль X

  const pommel = new THREE.CylinderGeometry(0.038, 0.038, 0.024, 20)
  pommel.rotateX(Math.PI / 2) // дисковое навершие в плоскости XY

  const belt = new THREE.TorusGeometry(0.145, 0.018, 8, 24)
  belt.rotateX(Math.PI / 2)

  const plumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.01, 0.11, 0),
    new THREE.Vector3(-0.1, 0.12, 0),
    new THREE.Vector3(-0.2, 0.06, 0),
    new THREE.Vector3(-0.26, -0.03, 0)
  ])

  const tail = new THREE.ConeGeometry(0.08, 0.14, 16, 1, true)
  tail.rotateZ(Math.PI / 2 + 0.5)

  return {
    limb: unitCyl(1), // масштабируется по радиусу и длине
    // Конечности сужаются как мышцы: радиус у проксимального (нижнего, −Y) и дистального (+Y) концов
    thigh: unitCyl(0.08, 0.058),
    shin: unitCyl(0.056, 0.04),
    upperArm: unitCyl(0.052, 0.042),
    forearm: unitCyl(0.045, 0.036),
    torso: new THREE.CylinderGeometry(0.19, 0.15, 1, 24),
    hips: new THREE.CylinderGeometry(0.15, 0.16, 1, 24),
    skirt: new THREE.CylinderGeometry(0.17, 0.215, 1, 24, 1, true),
    sphere: new THREE.SphereGeometry(1, 20, 14),
    blade,
    fuller: new THREE.BoxGeometry(0.006, BODY.blade * 0.6, 0.0055).translate(0, BODY.blade * 0.33, 0),
    crossguard,
    crossEnd: new THREE.SphereGeometry(0.019, 12, 8),
    grip: new THREE.CylinderGeometry(0.017, 0.017, BODY.grip, 12).translate(0, -BODY.grip / 2, 0),
    pommel,
    belt,
    visor: new THREE.BoxGeometry(0.04, 0.018, 0.16),
    plume: new THREE.TubeGeometry(plumeCurve, 20, 0.022, 8, false),
    tail,
    hitRing: new THREE.TorusGeometry(1, 0.12, 8, 32),
    hitDot: new THREE.SphereGeometry(0.03, 12, 8)
  }
}
type Geometries = ReturnType<typeof createGeometries>

// ── Вспомогательные функции размещения ──────────────────────────────
const tmpV = new THREE.Vector3()
const tmpM = new THREE.Matrix4()

/** Цилиндр единичной длины между точками a и b */
function placeSegment(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, radius: number) {
  tmpV.subVectors(b, a)
  const len = Math.max(tmpV.length(), 1e-4)
  mesh.position.copy(a).addScaledVector(tmpV, 0.5)
  mesh.quaternion.setFromUnitVectors(UP, tmpV.normalize())
  mesh.scale.set(radius, len, radius)
}

/** Ориентация объекта по осям: x и y (z достраивается) */
function placeBasis(obj: THREE.Object3D, x: THREE.Vector3, y: THREE.Vector3, origin: THREE.Vector3) {
  const yy = y.clone().normalize()
  const zz = new THREE.Vector3().crossVectors(x, yy).normalize()
  const xx = new THREE.Vector3().crossVectors(yy, zz)
  tmpM.makeBasis(xx, yy, zz)
  obj.quaternion.setFromRotationMatrix(tmpM)
  obj.position.copy(origin)
}

// ── Рыцарь ───────────────────────────────────────────────────────────
class Knight {
  readonly root = new THREE.Group()
  private parts: Record<string, THREE.Mesh> = {}
  private head = new THREE.Group()
  private sword = new THREE.Group()

  constructor(G: Geometries, M: Materials, cloth: THREE.Material) {
    const mesh = (name: string, geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = this.root) => {
      const m = new THREE.Mesh(geo, mat)
      m.castShadow = true
      m.receiveShadow = true
      parent.add(m)
      this.parts[name] = m
      return m
    }
    // Ноги
    for (const s of ['L', 'R']) {
      mesh('thigh' + s, G.thigh, cloth)
      mesh('shin' + s, G.shin, M.steel)
      mesh('foot' + s, G.limb, M.steelDark)
      mesh('knee' + s, G.sphere, M.steel)
    }
    // Корпус
    mesh('skirt', G.skirt, cloth)
    mesh('torso', G.torso, cloth)
    mesh('hips', G.hips, cloth)
    mesh('belt', G.belt, M.leather)
    mesh('neck', G.limb, M.steel)
    // Руки
    for (const s of ['L', 'R']) {
      mesh('shoulder' + s, G.sphere, M.steel)
      mesh('upper' + s, G.upperArm, cloth)
      mesh('fore' + s, G.forearm, M.steel)
      mesh('elbow' + s, G.sphere, M.steel)
      mesh('hand' + s, G.sphere, M.steelDark)
    }
    // Голова: салад, забрало, бевор, хвост, плюмаж
    this.root.add(this.head)
    const helmet = mesh('helmet', G.sphere, M.steel, this.head)
    helmet.scale.setScalar(BODY.headR)
    const visor = mesh('visor', G.visor, M.steelDark, this.head)
    visor.position.set(BODY.headR * 0.92, 0.012, 0)
    const bevor = mesh('bevor', G.sphere, M.steel, this.head)
    bevor.scale.setScalar(0.07)
    bevor.position.set(0.045, -0.065, 0)
    const tail = mesh('tail', G.tail, M.steel, this.head)
    tail.position.set(-0.1, -0.06, 0)
    mesh('plume', G.plume, cloth, this.head)
    // Меч
    this.root.add(this.sword)
    mesh('blade', G.blade, M.blade, this.sword)
    mesh('fuller', G.fuller, M.steelDark, this.sword)
    mesh('cross', G.crossguard, M.hilt, this.sword)
    mesh('crossA', G.crossEnd, M.hilt, this.sword).position.set(BODY.crossHalf, 0, 0)
    mesh('crossB', G.crossEnd, M.hilt, this.sword).position.set(-BODY.crossHalf, 0, 0)
    mesh('grip', G.grip, M.leather, this.sword)
    mesh('pommel', G.pommel, M.hilt, this.sword).position.set(0, -(BODY.grip + BODY.pommel), 0)
  }

  update(sk: Skeleton, W: (p: Vec3) => THREE.Vector3, D: (p: Vec3) => THREE.Vector3) {
    const P = this.parts
    const seg = (name: string, a: Vec3, b: Vec3, r: number) => placeSegment(P[name], W(a), W(b), r)
    const ball = (name: string, c: Vec3, r: number) => {
      P[name].position.copy(W(c))
      P[name].scale.setScalar(r)
    }

    // Конечности с конусом заданы в геометрии — масштаб только по длине
    seg('thighL', sk.hipL, sk.kneeL, 1)
    seg('thighR', sk.hipR, sk.kneeR, 1)
    seg('shinL', sk.kneeL, sk.footL, 1)
    seg('shinR', sk.kneeR, sk.footR, 1)
    seg('footL', sk.footL, sk.toeL, 0.04)
    seg('footR', sk.footR, sk.toeR, 0.04)
    ball('kneeL', sk.kneeL, 0.058)
    ball('kneeR', sk.kneeR, 0.058)

    // Корпус ориентирован по линии плеч и позвоночнику
    const right = W(sk.shoulderR).sub(W(sk.shoulderL)).normalize()
    const spine = D(sk.spine)
    const pelvis = W(sk.pelvis)
    const chest = W(sk.chest)
    // Грудная клетка шире талии; таз — отдельный короткий объём
    const waist = pelvis.clone().addScaledVector(spine, 0.12)
    placeBasis(P.torso, right, spine, waist.clone().lerp(chest, 0.5))
    P.torso.scale.set(1, chest.distanceTo(waist) + 0.04, 0.62)
    placeBasis(P.hips, right, spine, pelvis.clone().addScaledVector(spine, 0.04))
    P.hips.scale.set(1, 0.18, 0.7)

    // Подол: от пояса до середины бёдер
    const skirtBottom = W(sk.hipL)
      .lerp(W(sk.kneeL), 0.4)
      .add(W(sk.hipR).lerp(W(sk.kneeR), 0.4))
      .multiplyScalar(0.5)
    const skirtTop = pelvis.clone().addScaledVector(spine, 0.04)
    placeSegment(P.skirt, skirtBottom, skirtTop, 1)
    P.skirt.scale.x = 0.95
    P.skirt.scale.z = 0.8

    placeBasis(P.belt, right, spine, pelvis.clone().addScaledVector(spine, 0.07))
    P.belt.scale.set(1, 1, 0.7)

    seg('neck', sk.chest, sk.head, 0.05)

    // Голова смотрит туда же, куда лицо
    const face = D(sk.faceDir)
    placeBasis(this.head, face, spine, W(sk.head))

    for (const s of ['L', 'R'] as const) {
      const sh = s === 'L' ? sk.shoulderL : sk.shoulderR
      const el = s === 'L' ? sk.elbowL : sk.elbowR
      const hd = s === 'L' ? sk.handL : sk.handR
      ball('shoulder' + s, sh, 0.078)
      seg('upper' + s, sh, el, 1)
      seg('fore' + s, el, hd, 1)
      ball('elbow' + s, el, 0.05)
      ball('hand' + s, hd, 0.047)
    }

    // Меч: x — вдоль гарды (плоскость лезвий), y — вдоль клинка
    placeBasis(this.sword, D(sk.guardAxis), D(sk.dir), W(sk.hilt))
  }

  dispose() {
    this.root.removeFromParent()
  }
}

// ── Сцена ────────────────────────────────────────────────────────────
export interface Stage {
  setScene(scene: Scene): void
  render(time: number, trail: boolean, opts?: RenderOpts): void
  resetView(): void
  resize(): void
  dispose(): void
}

export function createStage(container: HTMLElement): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.domElement.style.display = 'block'
  renderer.domElement.style.width = '100%'
  renderer.domElement.style.height = '100%'
  renderer.domElement.style.touchAction = 'none'
  container.appendChild(renderer.domElement)

  const scene3 = new THREE.Scene()

  // Окружение — для отражений на стали
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene3.environment = envTex

  // Свет
  scene3.add(new THREE.HemisphereLight(0xffffff, 0x404858, 0.6))
  const sun = new THREE.DirectionalLight(0xffffff, 1.6)
  sun.position.set(2, 6, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = -4
  sun.shadow.camera.right = 4
  sun.shadow.camera.top = 4
  sun.shadow.camera.bottom = -4
  sun.shadow.bias = -0.0005
  scene3.add(sun)
  scene3.add(sun.target)

  // Пол: только тень и тонкая сетка — фон берётся из темы страницы
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  )
  ground.receiveShadow = true
  scene3.add(ground)
  const grid = new THREE.GridHelper(10, 20, 0x8892a0, 0x8892a0)
  ;(grid.material as THREE.Material).transparent = true
  ;(grid.material as THREE.Material).opacity = 0.18
  scene3.add(grid)

  const G = createGeometries()
  const M = createMaterials()
  const me = new Knight(G, M, M.red)
  const opp = new Knight(G, M, M.blue)
  scene3.add(me.root)
  // Подсветка кинетической цепи: полупрозрачные «лучи» поверх звеньев бойца
  const CHAIN_SEGS: [ChainPart, number][] = [
    ['legs', 0.06], ['legs', 0.05], ['legs', 0.06], ['legs', 0.05],
    ['pelvis', 0.08], ['pelvis', 0.1], ['torso', 0.1], ['torso', 0.05],
    ['arms', 0.045], ['arms', 0.04], ['arms', 0.045], ['arms', 0.04], ['arms', 0.02]
  ]
  const chainMeshes = CHAIN_SEGS.map(() => {
    const m = new THREE.Mesh(G.limb, M.chain.clone())
    m.renderOrder = 20
    m.visible = false
    scene3.add(m)
    return m
  })
  scene3.add(opp.root)

  // Следы острия и отметки
  const trails = {
    me: null as THREE.Mesh | null,
    opp: null as THREE.Mesh | null,
    meHilt: null as THREE.Mesh | null
  }
  // Метки перегруженных суставов
  const strainMarks = [0, 1].map(() => {
    const m = new THREE.Mesh(G.hitDot, M.strain)
    m.renderOrder = 21
    m.visible = false
    scene3.add(m)
    return m
  })
  const hitRings = [new THREE.Mesh(G.hitRing, M.hit), new THREE.Mesh(G.hitRing, M.hit)]
  const hitDots = [new THREE.Mesh(G.hitDot, M.hit), new THREE.Mesh(G.hitDot, M.hit)]
  const bindRing = new THREE.Mesh(G.hitRing, M.bind)
  for (const o of [...hitRings, ...hitDots, bindRing]) {
    o.renderOrder = 10
    o.visible = false
    scene3.add(o)
  }

  // Камера
  const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 50)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.enablePan = false
  controls.minDistance = 2
  controls.maxDistance = 12
  controls.maxPolarAngle = Math.PI * 0.49

  let current: Scene | null = null
  let distance = 0

  const toWorld = (p: Vec3, isOpp: boolean) =>
    isOpp ? new THREE.Vector3(distance - p[0], p[1], -p[2]) : new THREE.Vector3(p[0], p[1], p[2])
  /** Направление: для противника — поворот на 180° вокруг вертикали */
  const toWorldDir = (p: Vec3, isOpp: boolean) =>
    isOpp ? new THREE.Vector3(-p[0], p[1], -p[2]) : new THREE.Vector3(p[0], p[1], p[2])

  function resetView() {
    const target = new THREE.Vector3(distance / 2, 1.0, 0)
    const R = distance > 0 ? 5.4 : 4.2
    const yaw = (20 * Math.PI) / 180
    camera.position.set(target.x + R * Math.sin(yaw), 1.55, target.z + R * Math.cos(yaw))
    controls.target.copy(target)
    controls.update()
  }

  function setScene(scene: Scene) {
    const changedLayout = !current || !!current.frames[0].opp !== !!scene.frames[0].opp
    current = scene
    distance = scene.frames[0].opp ? (scene.distance ?? DEFAULT_DISTANCE) : 0
    opp.root.visible = !!scene.frames[0].opp
    sun.target.position.set(distance / 2, 0, 0)
    if (changedLayout) resetView()
  }

  function updateTrail(
    key: 'me' | 'opp' | 'meHilt',
    time: number,
    isOpp: boolean,
    enabled: boolean,
    point: 'tip' | 'hilt' = 'tip',
    steps = 14,
    dt = 0.022
  ) {
    const old = trails[key]
    if (old) {
      old.geometry.dispose()
      old.removeFromParent()
      trails[key] = null
    }
    if (!enabled || !current) return
    const pts: THREE.Vector3[] = []
    for (let k = 0; k <= steps; k++) {
      const tk = time - k * dt
      if (tk < 0) break
      const s = samplePose(current, tk)
      const pose = isOpp ? s.opp : s.me
      if (!pose) return
      pts.push(toWorld(solveSkeleton(pose, isOpp ? s.oppLift : s.meLift)[point], isOpp))
    }
    if (pts.length < 3 || pts[0].distanceTo(pts[pts.length - 1]) < 0.05) return
    const curve = new THREE.CatmullRomCurve3(pts)
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.008, 6, false), point === 'hilt' ? M.trailHilt : isOpp ? M.trailGrey : M.trailRed)
    mesh.renderOrder = 5
    scene3.add(mesh)
    trails[key] = mesh
  }

  // ── Траектории: строятся один раз на сцену, прогресс — через drawRange ──
  const RADIAL = 6
  interface PathMesh {
    faint: THREE.Mesh
    bright: THREE.Mesh
    /** Доля длины пути, пройденная к каждой исходной точке */
    frac: number[]
    segments: number
  }
  let pathScene: Scene | null = null
  let pathMeshes: PathMesh[] = []
  const pathDots = [M.trailRed, M.trailHilt].map((mat) => {
    const m = new THREE.Mesh(G.hitDot, mat)
    m.renderOrder = 6
    m.visible = false
    scene3.add(m)
    return m
  })

  function disposePaths() {
    pathMeshes.forEach((p) => {
      for (const m of [p.faint, p.bright]) {
        m.geometry.dispose()
        ;(m.material as THREE.Material).dispose()
        m.removeFromParent()
      }
    })
    pathMeshes = []
    pathScene = null
  }

  function buildPath(points: Vec3[], color: number, radius: number): PathMesh | null {
    // Совпадающие точки (выдержки кадров) убираем — кривая из них вырождается
    const pts: THREE.Vector3[] = []
    const idx: number[] = []
    points.forEach((p) => {
      const v = toWorld(p, false)
      if (!pts.length || v.distanceTo(pts[pts.length - 1]) > 0.002) pts.push(v)
      idx.push(pts.length - 1)
    })
    if (pts.length < 3) return null
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]))
    const len = cum[cum.length - 1] || 1
    const curve = new THREE.CatmullRomCurve3(pts)
    const segments = Math.min(400, pts.length * 2)
    const make = (opacity: number) =>
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, segments, radius, RADIAL, false),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
      )
    const faint = make(0.22)
    const bright = make(0.85)
    faint.renderOrder = bright.renderOrder = 5
    scene3.add(faint, bright)
    return { faint, bright, frac: idx.map((k) => cum[k] / len), segments }
  }

  function updatePaths(time: number, enabled: boolean, sk: Skeleton) {
    if (!enabled || !current) {
      pathMeshes.forEach((p) => (p.faint.visible = p.bright.visible = false))
      pathDots.forEach((d) => (d.visible = false))
      return
    }
    if (pathScene !== current) {
      disposePaths()
      const data = scenePaths(current)
      pathMeshes = [buildPath(data.tip, 0xef4444, 0.006), buildPath(data.hilt, 0x7c3aed, 0.008)].filter(
        (p): p is PathMesh => !!p
      )
      pathScene = current
    }
    const n = pathProgress(scenePaths(current), time)
    pathMeshes.forEach((p) => {
      p.faint.visible = p.bright.visible = true
      const f = n > 0 ? p.frac[Math.min(p.frac.length - 1, n - 1)] : 0
      p.bright.geometry.setDrawRange(0, Math.floor(f * p.segments) * RADIAL * 6)
    })
    ;[sk.tip, sk.hilt].forEach((v, i) => {
      pathDots[i].visible = true
      pathDots[i].position.copy(toWorld(v, false))
      pathDots[i].scale.setScalar(0.7)
    })
  }

  function updateChain(time: number, enabled: boolean, sk: Skeleton) {
    const st = enabled && current ? chainAt(current, time) : null
    if (!st) {
      chainMeshes.forEach((m) => (m.visible = false))
      return
    }
    const W = (p: Vec3) => toWorld(p, false)
    const waist = add(sk.pelvis, mul(sk.spine, 0.12))
    const ends: [Vec3, Vec3][] = [
      [sk.hipL, sk.kneeL], [sk.kneeL, sk.footL], [sk.hipR, sk.kneeR], [sk.kneeR, sk.footR],
      [sk.hipL, sk.hipR], [sk.pelvis, waist], [waist, sk.chest], [sk.shoulderL, sk.shoulderR],
      [sk.shoulderL, sk.elbowL], [sk.elbowL, sk.handL], [sk.shoulderR, sk.elbowR], [sk.elbowR, sk.handR],
      [sk.hilt, add(sk.hilt, mul(sk.dir, 0.35))]
    ]
    chainMeshes.forEach((m, i) => {
      const [part, r] = CHAIN_SEGS[i]
      const v = st[part]
      m.visible = v > 0.03
      if (!m.visible) return
      placeSegment(m, W(ends[i][0]), W(ends[i][1]), r)
      ;(m.material as THREE.MeshBasicMaterial).opacity = 0.8 * v
    })
  }

  function render(time: number, trail: boolean, opts: RenderOpts = {}) {
    if (!current) return
    const s = samplePose(current, time)
    const meSk = solveSkeleton(s.me, s.meLift)
    me.update(
      meSk,
      (p) => toWorld(p, false),
      (p) => toWorldDir(p, false)
    )
    let oppSk: Skeleton | null = null
    if (s.opp) {
      oppSk = solveSkeleton(s.opp, s.oppLift)
      opp.update(
        oppSk,
        (p) => toWorld(p, true),
        (p) => toWorldDir(p, true)
      )
    }

    // Полные траектории острия и рукояти; короткий след острия при них не нужен
    updateTrail('me', time, false, trail && !opts.paths)
    updatePaths(time, !!opts.paths, meSk)
    updateChain(time, !!opts.chain, meSk)

    // Перегруженные суставы (демонстрация ошибки)
    const strained = current.frames[s.frame].strain
    strainMarks.forEach((m, i) => {
      const j = strained?.[i]
      m.visible = !!j && s.sinceArrival >= 0
      if (!m.visible || !j) return
      m.position.copy(toWorld(jointPoint(meSk, j), false))
      m.scale.setScalar(1.6 + 0.4 * Math.sin(time * 9))
    })
    updateTrail('opp', time, true, trail && !!s.opp)

    // Попадание
    const frame = current.frames[s.frame]
    const arrived = s.sinceArrival >= 0
    hitRings.forEach((r) => (r.visible = false))
    hitDots.forEach((d) => (d.visible = false))
    if (frame.hit && arrived) {
      const who = frame.hit === 'both' ? [false, true] : [frame.hit === 'opp']
      who.forEach((isOpp, i) => {
        const sk = isOpp ? oppSk : meSk
        if (!sk) return
        const p = toWorld(sk.tip, isOpp)
        const k = Math.min(1, s.sinceArrival / 0.35)
        hitRings[i].visible = hitDots[i].visible = true
        hitRings[i].position.copy(p)
        hitRings[i].scale.setScalar(0.05 + 0.08 * k)
        hitRings[i].lookAt(camera.position)
        ;(hitRings[i].material as THREE.MeshBasicMaterial).opacity = 1 - k * 0.6
        hitDots[i].position.copy(p)
      })
    }

    // Связка: ближайшая точка между клинками
    bindRing.visible = false
    if (frame.bind && arrived && oppSk) {
      const a0 = toWorld(meSk.hilt, false)
      const a1 = toWorld(meSk.tip, false)
      const b0 = toWorld(oppSk.hilt, true)
      const b1 = toWorld(oppSk.tip, true)
      let best = Infinity
      const pa = new THREE.Vector3()
      const pb = new THREE.Vector3()
      for (let i = 0; i <= 20; i++) {
        pa.lerpVectors(a0, a1, i / 20)
        for (let j = 0; j <= 20; j++) {
          pb.lerpVectors(b0, b1, j / 20)
          const d = pa.distanceTo(pb)
          if (d < best) {
            best = d
            bindRing.position.copy(pa).add(pb).multiplyScalar(0.5)
          }
        }
      }
      bindRing.visible = true
      bindRing.scale.setScalar(0.08)
      bindRing.lookAt(camera.position)
    }

    controls.update()
    renderer.render(scene3, camera)
  }

  function resize() {
    const w = container.clientWidth
    const h = container.clientHeight
    if (!w || !h) return
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  function dispose() {
    controls.dispose()
    for (const t of Object.values(trails)) t?.geometry.dispose()
    disposePaths()
    chainMeshes.forEach((m) => (m.material as THREE.Material).dispose())
    Object.values(G).forEach((g) => g.dispose())
    Object.values(M).forEach((m) => m.dispose())
    ground.geometry.dispose()
    ;(ground.material as THREE.Material).dispose()
    grid.geometry.dispose()
    ;(grid.material as THREE.Material).dispose()
    envTex.dispose()
    pmrem.dispose()
    me.dispose()
    opp.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }

  resize()
  return { setScene, render, resetView, resize, dispose }
}
