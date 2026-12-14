import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Vec3 } from '../types'
import { BODY, type Skeleton } from '../rig'

/**
 * Рыцарь из Blender (public/models/knight/knight.glb). Модель разбита на узлы-кости: pelvis, torso,
 * head, upperArm_L, foreArm_L, hand_L, thigh_L, shin_L, foot_L, skirtF, skirtB, sword…
 * Детали каждого узла лежат в его локальных координатах. Каждый кадр узлу ставится
 * система координат по тем же правилам, по которым она строилась в Blender
 * (см. kn.py: frames): ось Y — вдоль кости, Z — «вперёд» без составляющей по Y, X = Y × Z.
 * Поэтому все анимации учебника работают с моделью без изменений.
 */

const BASE = `${import.meta.env.BASE_URL}models/knight/`
const GROUPS = [
  'pelvis', 'torso', 'head', 'skirtF', 'skirtB', 'sword',
  'upperArm_L', 'foreArm_L', 'hand_L', 'thigh_L', 'shin_L', 'foot_L',
  'upperArm_R', 'foreArm_R', 'hand_R', 'thigh_R', 'shin_R', 'foot_R'
] as const
type GroupName = (typeof GROUPS)[number]

/** Геометрия узлов: по одной склейке на материал */
type ModelData = Record<string, { material: string; geometry: THREE.BufferGeometry }[]>

let loading: Promise<ModelData> | null = null

export function loadKnightModel(): Promise<ModelData> {
  loading ??= new GLTFLoader().loadAsync(`${BASE}knight.glb`).then((gltf) => {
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
 * Кромка светлеет пятнами: chip = smoothstep(0.22, 0.6, G − 0.9 · шум), там же сталь глаже.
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
         float wearChip = smoothstep(0.22, 0.6, vColor.g - 0.9 * wearN);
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
export function createModelMaterials(team: 'red' | 'blue') {
  const tl = new THREE.TextureLoader()
  const tex = (file: string, color = true) => {
    const t = tl.load(BASE + file)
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
        color: new THREE.Color(1.4, 1.4, 1.4),
        metalness: 1,
        roughness: 1,
        vertexColors: true,
        envMapIntensity: 1.6,
        // Пластины — односторонние оболочки с торцом: изнутри их тоже видно
        side: THREE.DoubleSide
      }),
      new THREE.Color(0.34, 0.325, 0.3)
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

export class ModelKnight {
  readonly root = new THREE.Group()
  private nodes = {} as Record<GroupName, THREE.Group>

  constructor(data: ModelData, materials: Record<string, THREE.Material>) {
    for (const name of GROUPS) {
      const g = new THREE.Group()
      g.name = name
      for (const part of data[name] ?? []) {
        const mesh = new THREE.Mesh(part.geometry, materials[part.material] ?? materials.Steel)
        mesh.castShadow = true
        mesh.receiveShadow = true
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
    const knees = W(sk.kneeL).add(W(sk.kneeR)).multiplyScalar(0.5)
    const hips = W(sk.hipL).add(W(sk.hipR)).multiplyScalar(0.5)
    const skirtUp = hips.sub(knees).normalize()

    setFrame(N.pelvis, pelvis, spine, fwd)
    setFrame(N.torso, pelvis.clone().addScaledVector(spine, 0.04), spine, fwd)
    setFrame(N.head, W(sk.head), spine, D(sk.faceDir))
    const skirtTop = pelvis.clone().addScaledVector(spine, 0.02)
    setFrame(N.skirtF, skirtTop, skirtUp, fwd)
    setFrame(N.skirtB, skirtTop, skirtUp, fwd)
    const dir = D(sk.dir)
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
      setFrame(N[`upperArm_${s}`], sh, el.clone().sub(sh), fwd)
      setFrame(N[`foreArm_${s}`], el, wr.clone().sub(el), fwd)
      setFrame(N[`hand_${s}`], hd, dir, wr.clone().sub(hd))
      setFrame(N[`thigh_${s}`], hip, kn.clone().sub(hip), fwd)
      setFrame(N[`shin_${s}`], kn, ft.clone().sub(kn), toeDir)
      setFrame(N[`foot_${s}`], new THREE.Vector3(ft.x, Math.max(0, ft.y - BODY.footY), ft.z), up, toeDir)
    }
  }

  dispose() {
    this.root.removeFromParent()
  }
}
