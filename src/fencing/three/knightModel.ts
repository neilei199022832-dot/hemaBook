import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../types'
import { BODY, type Skeleton } from '../rig'
import { SkirtPanel, type PanelName } from './cloth'

/**
 * Рыцарь из Blender (public/models/knight/knight.glb). Модель разбита на узлы-кости: pelvis, torso,
 * head, pauldron_L, upperArm_L, elbow_L, foreArm_L, hand_L, fauld_L, tace_L, tasset_L, thigh_L, knee_L, shin_L, foot_L,
 * skirtF, skirtB, sword…
 * Детали каждого узла лежат в его локальных координатах. Каждый кадр узлу ставится
 * система координат по тем же правилам, по которым она строилась в Blender
 * (см. kn.py: frames): ось Y — вдоль кости, Z — «вперёд» без составляющей по Y, X = Y × Z.
 * Поэтому все анимации учебника работают с моделью без изменений.
 */

const BASE = `${import.meta.env.BASE_URL}models/knight/`
/** Адрес с версией: без неё PWA навсегда оставляет первую сохранённую модель */
const asset = (file: string) => `${BASE}${file}?v=${__KNIGHT_VERSION__}`
const GROUPS = [
  'pelvis', 'torso', 'head', 'skirtF', 'skirtB', 'sword',
  'pauldron_L', 'yoke_L', 'upperArm_L', 'elbow_L', 'foreArm_L', 'hand_L', 'fauld_L', 'tace_L', 'tasset_L', 'thigh_L', 'knee_L', 'shin_L', 'foot_L',
  'pauldron_R', 'yoke_R', 'upperArm_R', 'elbow_R', 'foreArm_R', 'hand_R', 'fauld_R', 'tace_R', 'tasset_R', 'thigh_R', 'knee_R', 'shin_R', 'foot_R'
] as const
type GroupName = (typeof GROUPS)[number]

/** Геометрия узлов: по одной склейке на материал */
type ModelData = Record<string, { material: string; geometry: THREE.BufferGeometry }[]>

let loading: Promise<ModelData> | null = null

/** Один обрыв связи не должен оставлять без 3D: ещё две попытки с паузой */
async function fetchModel() {
  for (let attempt = 1; ; attempt++) {
    try {
      return await new GLTFLoader().loadAsync(asset('knight.glb'))
    } catch (e) {
      if (attempt === 3) throw e
      await new Promise((r) => setTimeout(r, attempt * 1000))
    }
  }
}

export function loadKnightModel(): Promise<ModelData> {
  loading ??= fetchModel().then((gltf) => {
    const data: ModelData = {}
    gltf.scene.updateMatrixWorld(true)
    for (const name of GROUPS) {
      const node = gltf.scene.getObjectByName(name)
      if (!node) continue
      const inv = node.matrixWorld.clone().invert()
      const byMat = new Map<string, THREE.BufferGeometry[]>()
      node.traverse((o) => {
        const m = o as THREE.Mesh
        if (!m.isMesh) return
        // В локальные координаты узла; атрибуты приводим к общему набору, чтобы склеить
        const g = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld))
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
        if (!g.attributes.color) {
          // Износ по умолчанию: без затенения (R = 1) и без потёртых кромок (G = 0)
          const c = new Float32Array(g.attributes.position.count * 4)
          for (let i = 0; i < c.length; i += 4) c.set([1, 0, 0, 1], i)
          g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4))
        }
        for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(key)) g.deleteAttribute(key)
        if (g.attributes.color.itemSize === 3) {
          const src = g.attributes.color
          const c = new Float32Array(src.count * 4)
          for (let i = 0; i < src.count; i++) c.set([src.getX(i), src.getY(i), src.getZ(i), 1], i * 4)
          g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4))
        }
        if (g.attributes.color.normalized || !(g.attributes.color.array instanceof Float32Array)) {
          const src = g.attributes.color
          const c = new Float32Array(src.count * 4)
          for (let i = 0; i < src.count; i++) c.set([src.getX(i), src.getY(i), src.getZ(i), src.getW(i)], i * 4)
          g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4))
        }
        const key = (Array.isArray(m.material) ? m.material[0] : m.material).name || 'Steel'
        const list = byMat.get(key) ?? []
        list.push(g)
        byMat.set(key, list)
      })
      data[name] = [...byMat].map(([material, geos]) => ({ material, geometry: mergeGeometries(geos) ?? geos[0] }))
    }
    return data
  })
  loading.catch(() => (loading = null))
  return loading
}

/**
 * Износ из цвета вершин (атрибут Wear из Blender): R — затенение углублений, G — близость к кромке пластины.
 * Кромка светлеет пятнами: chip = smoothstep(0.25, 0.55, G − 0.55 · шум), там же сталь глаже.
 * Та же формула — в kn.py (wear_material); менять синхронно.
 */
const WEAR_NOISE = /* glsl */ `
uniform vec3 wornColor;
float wearHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wearNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(wearHash(i), wearHash(i + vec2(1.0, 0.0)), u.x), mix(wearHash(i + vec2(0.0, 1.0)), wearHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
`

/** worn — цвет потёртой кромки (линейный); без него от цвета вершин берётся только затенение */
function addWear(mat: THREE.MeshStandardMaterial, worn?: THREE.Color) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.wornColor = { value: worn ?? new THREE.Color(0, 0, 0) }
    const color = worn
      ? `float wearN = 0.5 * wearNoise(vMapUv * 24.0) + 0.3 * wearNoise(vMapUv * 53.0) + 0.2 * wearNoise(vMapUv * 117.0);
         float wearChip = smoothstep(0.25, 0.55, vColor.g - 0.55 * wearN);
         diffuseColor.rgb = mix(diffuseColor.rgb * vColor.r, wornColor, wearChip);`
      : 'diffuseColor.rgb *= vColor.r;'
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WEAR_NOISE}`)
      .replace('#include <color_fragment>', color)
    if (worn) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.32, wearChip);'
      )
    }
  }
  mat.customProgramCacheKey = () => (worn ? 'knight-wear' : 'knight-ao')
  return mat
}

/** Материалы модели: общая сталь и котта в цвете бойца */
export function createModelMaterials(team: 'red' | 'blue', manager?: THREE.LoadingManager) {
  const tl = new THREE.TextureLoader(manager)
  const tex = (file: string, color = true) => {
    const t = tl.load(asset(file))
    // Развёртка glTF: начало координат сверху
    t.flipY = false
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    if (color) t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const steelMap = tex('steel_color.jpg')
  const steelRough = tex('steel_rough.jpg', false)
  const steelNormal = tex('steel_normal.jpg', false)
  return {
    Steel: addWear(
      new THREE.MeshStandardMaterial({
        map: steelMap,
        roughnessMap: steelRough,
        normalMap: steelNormal,
        normalScale: new THREE.Vector2(0.8, 0.8),
        // Карта цвета тёмная (воронёная сталь), поэтому её подсвечиваем множителем (тот же tint в parts.py)
        color: new THREE.Color(1.25, 1.25, 1.25),
        metalness: 1,
        roughness: 1,
        vertexColors: true,
        envMapIntensity: 1.6,
        // Пластины — односторонние оболочки с торцом: изнутри их тоже видно
        side: THREE.DoubleSide
      }),
      new THREE.Color(0.27, 0.25, 0.23)
    ),
    // Клинок чище лат: без раковин и потёртых кромок
    Blade: addWear(
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(0.62, 0.62, 0.6),
        roughnessMap: steelRough,
        normalMap: steelNormal,
        normalScale: new THREE.Vector2(0.25, 0.25),
        metalness: 1,
        roughness: 1,
        vertexColors: true,
        envMapIntensity: 1.6
      })
    ),
    Tabard: addWear(new THREE.MeshStandardMaterial({ map: tex(`tabard_${team}.jpg`), roughness: 0.92, side: THREE.DoubleSide, vertexColors: true })),
    Skirt: addWear(new THREE.MeshStandardMaterial({ map: tex(`skirt_${team}.jpg`), roughness: 0.92, side: THREE.DoubleSide, vertexColors: true })),
    Leather: addWear(new THREE.MeshStandardMaterial({ color: 0x24140c, roughness: 0.75, side: THREE.DoubleSide, vertexColors: true })),
    Brass: addWear(new THREE.MeshStandardMaterial({ color: 0x8c744a, metalness: 1, roughness: 0.45, side: THREE.DoubleSide, vertexColors: true })),
    // Стёганый поддоспешник: рукава, подмышки, штаны под пластинами
    Padding: addWear(new THREE.MeshStandardMaterial({ color: 0x25201d, roughness: 0.95, side: THREE.DoubleSide, vertexColors: true })),
    Black: new THREE.MeshBasicMaterial({ color: 0x050505, side: THREE.DoubleSide })
  } as Record<string, THREE.Material>
}

const tmpM = new THREE.Matrix4()

/** Система координат кости: Y — вдоль y, Z — zRef без составляющей по Y, X = Y × Z */
function setFrame(obj: THREE.Object3D, origin: THREE.Vector3, y: THREE.Vector3, zRef: THREE.Vector3) {
  const yy = y.clone().normalize()
  const z = zRef.clone().addScaledVector(yy, -zRef.dot(yy))
  if (z.lengthSq() < 1e-10) z.set(0, 0, 1).addScaledVector(yy, -yy.z)
  z.normalize()
  const x = new THREE.Vector3().crossVectors(yy, z)
  tmpM.makeBasis(x, yy, z)
  obj.quaternion.setFromRotationMatrix(tmpM)
  obj.position.copy(origin)
}

/** Доля и предел поворота промежуточных узлов — те же числа в kn.py */
const PAULDRON_K = 0.5
const PAULDRON_MAX = (42 * Math.PI) / 180
/** Пластины на бедре — цепочка: первая висит на поясе, каждая следующая качается на краю предыдущей */
const TACE = [['fauld', 0.24], ['tace', 0.52], ['tasset', 0.86]] as const
const TACE_TOP = 0.1
const TACE_H = 0.076
/** Высота пояса над тазом: к нему пришит подол (cloth.ts) */
const SKIRT_Y = 0.17
/** Стёганая «дельта»: опора на корпусе (вбок, вверх, вперёд) и длина в модели; узел растягивается до плеча */
const YOKE = [0.1, 0.45, 0.02]
const YOKE_LEN = 0.09
/** Поднятая вверх рука: опора поворота уводится вперёд, иначе у вертикали пластины проворачиваются рывком */
const ARM_BIAS = 1.2
const JOINT_REF = 0.35

/** Повернуть v так, как направление from поворачивается к to: на долю k угла, но не больше limit */
function turn(v: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3, k = 1, limit = Math.PI) {
  const axis = new THREE.Vector3().crossVectors(from, to)
  if (axis.lengthSq() < 1e-12) return v.clone()
  return v.clone().applyAxisAngle(axis.normalize(), Math.min(limit, k * from.angleTo(to)))
}

export class ModelKnight {
  readonly root = new THREE.Group()
  private nodes = {} as Record<GroupName, THREE.Group>
  private skirt: SkirtPanel[] = []

  constructor(data: ModelData, materials: Record<string, THREE.Material>) {
    for (const name of GROUPS) {
      const g = new THREE.Group()
      g.name = name
      const panel = (name === 'skirtF' || name === 'skirtB') && data[name] ? new SkirtPanel(name satisfies PanelName) : null
      if (panel) this.skirt.push(panel)
      for (const part of data[name] ?? []) {
        const mesh = new THREE.Mesh(panel ? panel.bind(part.geometry) : part.geometry, materials[part.material] ?? materials.Steel)
        mesh.castShadow = true
        mesh.receiveShadow = true
        // Ткань считается в мировых координатах, границы детали каждый кадр другие
        if (panel) mesh.frustumCulled = false
        g.add(mesh)
      }
      this.root.add(g)
      this.nodes[name] = g
    }
  }

  update(sk: Skeleton, W: (p: Vec3) => THREE.Vector3, D: (p: Vec3) => THREE.Vector3) {
    const N = this.nodes
    const spine = D(sk.spine)
    const right = W(sk.shoulderR).sub(W(sk.shoulderL)).normalize()
    const fwd = new THREE.Vector3().crossVectors(right, spine).normalize()
    if (fwd.dot(D(sk.faceDir)) < 0) fwd.negate()
    const up = new THREE.Vector3(0, 1, 0)
    const pelvis = W(sk.pelvis)
    // Ниже пояса «вперёд» — по оси бёдер: плечи в стойке скручены относительно таза
    const hipFwd = W(sk.hipR).sub(W(sk.hipL)).cross(spine).normalize()
    if (hipFwd.dot(fwd) < 0) hipFwd.negate()
    setFrame(N.pelvis, pelvis, spine, hipFwd)
    setFrame(N.torso, pelvis.clone().addScaledVector(spine, 0.04), spine, fwd)
    setFrame(N.head, W(sk.head), spine, D(sk.faceDir))
    if (this.skirt.length) {
      const body = {
        belt: pelvis.clone().addScaledVector(spine, SKIRT_Y), spine, fwd: hipFwd,
        legs: [[W(sk.hipL), W(sk.kneeL), W(sk.footL)], [W(sk.hipR), W(sk.kneeR), W(sk.footR)]] as [THREE.Vector3, THREE.Vector3, THREE.Vector3][]
      }
      const now = performance.now()
      this.skirt.forEach((p) => p.update(body, now))
    }
    const dir = D(sk.dir)
    const down = spine.clone().normalize().negate()
    setFrame(N.sword, W(sk.hilt), dir, new THREE.Vector3().crossVectors(D(sk.guardAxis), dir))

    for (const s of ['L', 'R'] as const) {
      const sh = W(s === 'L' ? sk.shoulderL : sk.shoulderR)
      const el = W(s === 'L' ? sk.elbowL : sk.elbowR)
      const wr = W(s === 'L' ? sk.wristL : sk.wristR)
      const hd = W(s === 'L' ? sk.handL : sk.handR)
      const hip = W(s === 'L' ? sk.hipL : sk.hipR)
      const kn = W(s === 'L' ? sk.kneeL : sk.kneeR)
      const ft = W(s === 'L' ? sk.footL : sk.footR)
      const toe = W(s === 'L' ? sk.toeL : sk.toeR)
      const toeDir = toe.clone().sub(ft)
      toeDir.y = 0
      toeDir.normalize()
      // «Вперёд» переносится вместе с костью: прямой fwd вырождался, когда рука направлена вперёд
      const ua = el.clone().sub(sh).normalize()
      const fa = wr.clone().sub(el).normalize()
      const ub = ua.clone().addScaledVector(fwd, ARM_BIAS * Math.max(0, -ua.dot(down))).normalize()
      const zu = turn(fwd, down, ub)
      setFrame(N[`pauldron_${s}`], sh, turn(down, down, ub, PAULDRON_K, PAULDRON_MAX), fwd)
      setFrame(N[`upperArm_${s}`], sh, ua, zu)
      const yoke = pelvis.clone().addScaledVector(spine, 0.04 + YOKE[1]).addScaledVector(fwd, YOKE[2])
        .addScaledVector(new THREE.Vector3().crossVectors(spine, fwd), s === 'L' ? YOKE[0] : -YOKE[0])
      const reachOut = sh.clone().sub(yoke)
      setFrame(N[`yoke_${s}`], yoke, reachOut, fwd)
      N[`yoke_${s}`].scale.set(1, reachOut.length() / YOKE_LEN, 1)
      setFrame(N[`foreArm_${s}`], el, fa, turn(zu, ua, fa))
      // Налокотник и наколенник: Z — наружу сгиба, Y — вдоль биссектрисы
      setFrame(N[`elbow_${s}`], el, ua.clone().add(fa), ua.clone().sub(fa).addScaledVector(zu, -JOINT_REF))
      setFrame(N[`hand_${s}`], hd, dir, wr.clone().sub(hd))
      const tt = kn.clone().sub(hip).normalize()
      const tb = ft.clone().sub(kn).normalize()
      const hinge = hip.clone().addScaledVector(down, -TACE_TOP)
      for (const [g, k] of TACE) {
        const d = turn(down, down, tt, k)
        setFrame(N[`${g}_${s}`], hinge, d, hipFwd)
        hinge.addScaledVector(d, TACE_H)
      }
      setFrame(N[`knee_${s}`], kn, tt.clone().add(tb), tt.clone().sub(tb).addScaledVector(hipFwd, JOINT_REF))
      setFrame(N[`thigh_${s}`], hip, kn.clone().sub(hip), hipFwd)
      setFrame(N[`shin_${s}`], kn, ft.clone().sub(kn), toeDir)
      setFrame(N[`foot_${s}`], new THREE.Vector3(ft.x, Math.max(0, ft.y - BODY.footY), ft.z), up, toeDir)
    }
  }

  dispose() {
    this.skirt.forEach((p) => p.dispose())
    this.root.removeFromParent()
  }
}
