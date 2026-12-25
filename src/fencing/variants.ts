import type { Frame, HitZone, Pose, Scene } from './types'
import { inGuard, oppIdle, pose, type GuardName } from './poses'
import { G } from './germanPoses'
import { F } from './fiorePoses'
import { hitGap } from './contact'
import { DEFAULT_DISTANCE, layoutScene } from './layout'
import { scenes } from './scenes'

/**
 * Варианты сцены приёма из разных исходных стоек.
 * Базовая сцена показывает приём из одной стойки; здесь стартовая стойка подменяется
 * выбранной, а действие приёма остаётся тем же — движок сам строит переход.
 */

/** id стойки в учебнике → поза движка */
export const GUARD_POSE: Record<string, GuardName> = {
  'vom-tag': 'vomTag',
  ochs: 'ochs',
  pflug: 'pflug',
  alber: 'alber',
  langort: 'langort',
  zornhut: 'zornhut',
  schrankhut: 'schrankhut',
  nebenhut: 'nebenhut',
  wechsel: 'wechsel',
  'posta-di-donna': 'donna',
  'posta-di-donna-sinistra': 'donnaLeft',
  'posta-di-finestra': 'finestra',
  'posta-longa': 'longa',
  'tutta-porta-di-ferro': 'tuttaPorta',
  'mezza-porta-di-ferro': 'mezzaPorta',
  'dente-di-zenghiaro': 'dente',
  'posta-breve': 'breve',
  'coda-longa': 'codaLonga',
  'posta-di-bicorno': 'bicorno',
  'posta-frontale': 'frontale'
}

export const GUARD_NAME: Record<string, string> = {
  'vom-tag': 'Vom Tag',
  ochs: 'Ochs',
  pflug: 'Pflug',
  alber: 'Alber',
  langort: 'Langort',
  zornhut: 'Zornhut',
  schrankhut: 'Schrankhut',
  nebenhut: 'Nebenhut',
  wechsel: 'Wechsel',
  'posta-di-donna': 'Posta di Donna',
  'posta-di-donna-sinistra': 'Posta di Donna la Sinestra',
  'posta-di-finestra': 'Posta di Finestra',
  'posta-longa': 'Posta Longa',
  'tutta-porta-di-ferro': 'Tutta Porta di Ferro',
  'mezza-porta-di-ferro': 'Mezza Porta di Ferro',
  'dente-di-zenghiaro': 'Dente di Zenghiaro',
  'posta-breve': 'Posta Breve',
  'coda-longa': 'Coda Longa',
  'posta-di-bicorno': 'Posta di Bicorno',
  'posta-frontale': 'Posta Frontale'
}

interface VariantSpec {
  /** Из какой стойки показывает базовая сцена (если это одна из исходных стоек) */
  defaultGuard?: string
  /** Индекс кадра, где боец стоит в стартовой стойке */
  startIndex: number
  /** Стойки, из которых меч не идёт в цель напрямик: снизу он сначала поднимается, сверху — опускается */
  via?: Record<string, Via>
  /** Своя сборка сцены, когда простой подмены стойки недостаточно; undefined — хватает подмены */
  build?: (guard: string) => Scene | undefined
}

/** Промежуточное положение меча между стойкой и ударом */
interface Via {
  me: Pose
  caption: string
}

const D = 2.3
const same = (a: Pose, b: Pose) => JSON.stringify(a) === JSON.stringify(b)

/** Укол из конкретной стойки */
function stichFrom(guard: string): Scene {
  const thrust: Record<string, Pose> = { ochs: G.stichHigh, pflug: G.stichLow, langort: G.stichLong }
  const caption: Record<string, string> = {
    ochs: 'Верхний укол из Ochs — прямо с шагом, в лицо',
    pflug: 'Нижний укол из Pflug — снизу вверх в лицо',
    langort: 'Из Langort остриё уже на линии — шаг, и укол в лицо'
  }
  return {
    distance: D,
    poster: 1,
    frames: [
      { me: inGuard(GUARD_POSE[guard]), opp: oppIdle(), hold: 0.6, caption: `Исходная стойка — ${GUARD_NAME[guard]}` },
      { me: thrust[guard], opp: oppIdle(), dur: 0.3, hold: 0.9, hit: 'me', caption: caption[guard] }
    ]
  }
}

/** Ansetzen: укол в момент замаха противника — из Ochs выше, из Pflug ниже */
function ansetzenFrom(guard: string): Scene {
  const g = inGuard(GUARD_POSE[guard])
  const [thrust, zone, target]: [Pose, HitZone, string] =
    guard === 'ochs' ? [G.ansetzenHigh, 'head', 'в лицо'] : [G.ansetzenLow, 'body', 'в грудь']
  return {
    distance: D,
    poster: 2,
    frames: [
      { me: g, opp: oppIdle(), hold: 0.6, caption: `Ждём в ${GUARD_NAME[guard]}, остриё на противнике` },
      { me: g, opp: inGuard('zornhut'), dur: 0.55, hold: 0.05, caption: 'Противник начинает большой замах…' },
      { me: thrust, opp: inGuard('zornhut'), dur: 0.3, hold: 1, hit: 'me', zone, caption: `…и получает укол ${target}, не успев ударить` }
    ]
  }
}

/** Krumphau из Schrankhut слева — свой: коротким лезвием, с прыжком левой ногой. Он показан в сцене самой стойки */
function krumphauFrom(guard: string): Scene | undefined {
  if (guard !== 'schrankhut') return undefined
  const [start, ...rest] = scenes.schrankhut.frames.slice(1)
  return { ...scenes.schrankhut, poster: 2, frames: [{ ...start, caption: `Исходная стойка — ${GUARD_NAME[guard]}` }, ...rest] }
}

/** Тот же клинок, но угол больше на n оборотов */
const turned = (p: Pose, n: number): Pose => ({ ...p, pitch: p.pitch + 360 * n })
/** То же направление и то же лезвие, если смотреть через спину */
const overBack = (p: Pose): Pose => ({ ...p, pitch: -180 - p.pitch, yaw: p.yaw - 180, roll: (p.roll ?? 0) - 180 })

/**
 * Сцена, где меч идёт к удару за спиной, а не перед собой: углы в кадрах удара отсчитаны через спину.
 * У исходного положения два лишних оборота: из него и обратно в него движок возьмёт ближайший путь.
 */
const throughBack = (guard: string, strike: Omit<Frame, 'opp'>[]): Scene => ({
  distance: D,
  poster: strike.findIndex((f) => f.hit) + 2,
  frames: [
    { me: turned(inGuard('pflug'), 2), caption: 'Исходное положение' },
    { me: inGuard(GUARD_POSE[guard]), dur: 0.6, hold: 0.5, caption: `Исходная стойка — ${GUARD_NAME[guard]}` },
    ...strike
  ].map((f) => ({ ...f, opp: oppIdle() }))
})
/** Кадры базовой сцены с i-го, повёрнутые через спину */
const from = (id: string, i: number, map = (p: Pose) => p) => scenes[id].frames.slice(i).map((f) => ({ ...f, me: map(f.me) }))

function mittelhauFrom(guard: string): Scene | undefined {
  if (guard !== 'nebenhut') return undefined
  const wind = pose({ hilt: [0.15, 1.4, 0.34], pitch: 4, yaw: 150, roll: 90, torsoYaw: 34, lean: 2 })
  return throughBack(guard, [
    { me: overBack(wind), dur: 0.42, hold: 0, caption: 'Меч поднимается сзади, клинок горизонтально…' },
    ...from('mittelhau', 2, overBack)
  ])
}

function sottanoFrom(guard: string): Scene | undefined {
  if (guard !== 'posta-di-donna') return undefined
  const up = (p: Pose) => turned(p, 1)
  return throughBack(guard, [
    { me: up(inGuard('codaLonga', { hilt: [0.15, 0.94, 0.3] })), dur: 0.42, hold: 0, caption: 'Остриё падает за спиной вниз…' },
    ...from('sottano', 2, up)
  ])
}

function mezzanoFrom(guard: string): Scene | undefined {
  if (guard === 'coda-longa') return throughBack(guard, from('mezzano', 2, (p) => turned(p, -1)))
  if (guard !== 'posta-di-donna-sinistra') return undefined
  return throughBack(guard, [
    { me: F.mezzanoLeftWind, dur: 0.3, hold: 0, caption: 'Клинок ложится горизонтально…' },
    { me: F.mezzanoLeftHit, dur: 0.36, hold: 0.9, hit: 'me', zone: 'body', caption: 'Медзано слева: поперёк коротким лезвием, с шагом левой' }
  ])
}

function fendenteFrom(guard: string): Scene | undefined {
  if (guard === 'coda-longa') {
    const over = (p: Pose) => turned(p, -1)
    return throughBack(guard, [
      { me: over(inGuard('donnaRise', { hilt: [0.22, 1.55, 0.24], torsoYaw: 26 })), dur: 0.42, hold: 0, caption: 'Меч поднимается сзади к плечу…' },
      ...from('fendente', 2, over)
    ])
  }
  if (guard !== 'posta-di-donna-sinistra') return undefined
  // Фенденте с левого плеча — роверсо: шаг левой, удар в правую сторону головы
  return throughBack(guard, [
    { me: F.roversoHit, dur: 0.36, hold: 0.25, hit: 'me', caption: 'Фенденте слева (роверсо): в правую сторону головы…' },
    { me: F.roversoEnd, dur: 0.32, hold: 0.8, caption: '…и проходит вниз, в Tutta Porta di Ferro' }
  ])
}

const TO_SHOULDER: Via = { me: inGuard('vomTagShoulder'), caption: 'Меч уходит к правому плечу…' }
const TO_SIDE: Via = { me: G.mittelWind, caption: 'Замах вправо, клинок горизонтально…' }
const RISE_LEFT_LEG: Via = { me: inGuard('donnaRise'), caption: 'Меч поднимается к правому плечу…' }
const RISE_RIGHT_LEG: Via = { me: inGuard('donnaRise', { leg: 'right', torsoYaw: 10 }), caption: RISE_LEFT_LEG.caption }

const SPECS: Record<string, VariantSpec> = {
  oberhau: { defaultGuard: 'vom-tag', startIndex: 1 },
  mittelhau: { startIndex: 1, build: mittelhauFrom, via: { zornhut: TO_SIDE, wechsel: TO_SIDE } },
  unterhau: {
    defaultGuard: 'wechsel',
    startIndex: 1,
    via: { ochs: { me: inGuard('nebenhut'), caption: 'Остриё падает вниз, меч уходит к правому боку…' } }
  },
  zornhau: { defaultGuard: 'vom-tag', startIndex: 0, via: { ochs: TO_SHOULDER } },
  versetzen: { defaultGuard: 'vom-tag', startIndex: 0 },
  krumphau: { defaultGuard: 'vom-tag', startIndex: 0, build: krumphauFrom },
  zwerchhau: { defaultGuard: 'vom-tag', startIndex: 0 },
  schielhau: { defaultGuard: 'vom-tag', startIndex: 0 },
  fehler: { defaultGuard: 'vom-tag', startIndex: 0, via: { ochs: TO_SHOULDER } },
  absetzen: { defaultGuard: 'pflug', startIndex: 0 },
  stich: { startIndex: 0, build: stichFrom },
  ansetzen: { defaultGuard: 'pflug', startIndex: 0, build: ansetzenFrom },
  // Фиоре
  fendente: {
    defaultGuard: 'posta-di-donna',
    startIndex: 1,
    build: fendenteFrom,
    via: {
      'posta-di-finestra': RISE_LEFT_LEG,
      'mezza-porta-di-ferro': RISE_RIGHT_LEG,
      'dente-di-zenghiaro': RISE_RIGHT_LEG
    }
  },
  sottano: { defaultGuard: 'tutta-porta-di-ferro', startIndex: 1, build: sottanoFrom },
  mezzano: { defaultGuard: 'posta-di-donna', startIndex: 1, build: mezzanoFrom },
  punta: {
    defaultGuard: 'posta-breve',
    startIndex: 1,
    via: {
      'posta-di-donna': { me: inGuard('finestra'), caption: 'Остриё выходит вперёд, рукоять у виска…' },
      'coda-longa': { me: inGuard('breve'), caption: 'Остриё выходит вперёд, руки у пояса…' },
      'posta-frontale': { me: inGuard('bicorno'), caption: 'Остриё опускается на противника…' }
    }
  },
  'scambiar-di-punta': { defaultGuard: 'tutta-porta-di-ferro', startIndex: 0 },
  'rompere-di-punta': { defaultGuard: 'posta-di-finestra', startIndex: 0 },
  incrosare: { defaultGuard: 'tutta-porta-di-ferro', startIndex: 0 }
}

export interface GuardChoice {
  /** Исходные стойки, из которых можно показать приём */
  guards: string[]
  /** Стойка базовой сцены (если она среди исходных) */
  defaultGuard?: string
}

/** Есть ли у приёма выбор исходной стойки */
export function guardChoice(termId: string, fromGuards: string[]): GuardChoice | null {
  const spec = SPECS[termId]
  const guards = fromGuards.filter((g) => GUARD_POSE[g])
  if (!spec || !scenes[termId] || guards.length === 0) return null
  // Одна стойка, и базовая сцена уже из неё — выбирать нечего
  if (guards.length === 1 && spec.defaultGuard === guards[0]) return null
  return { guards, defaultGuard: spec.defaultGuard }
}

/** Сцена приёма из выбранной стойки (без выбора — базовая сцена) */
export function sceneFor(termId: string, guard?: string | null): Scene | undefined {
  const base = scenes[termId]
  const spec = SPECS[termId]
  if (!base || !spec || !guard || guard === spec.defaultGuard) return base
  const own = spec.build?.(guard)
  if (own) return own

  const start = base.frames[spec.startIndex].me
  const g = inGuard(GUARD_POSE[guard])
  const frames: Frame[] = base.frames.map((f, i) => {
    if (i < spec.startIndex || !same(f.me, start)) return f
    return i === spec.startIndex
      ? { ...f, me: g, caption: `Исходная стойка — ${GUARD_NAME[guard]}` }
      : { ...f, me: g }
  })
  const via = spec.via?.[guard]
  if (!via) return { ...base, frames }

  let last = spec.startIndex
  while (frames[last + 1]?.me === g) last++
  // Противник начал бить, а боец ещё в стойке: меч меняет положение в это же время
  if (last > spec.startIndex) {
    frames[last] = { ...frames[last], me: via.me }
    return { ...base, frames }
  }
  frames.splice(last + 1, 0, { me: via.me, opp: frames[last].opp, dur: 0.35, hold: 0, caption: via.caption })
  return { ...base, frames, poster: base.poster && base.poster + 1 }
}

// ── Стойка противника ────────────────────────────────────────────────

/** В какой стойке противник стоит в начале сцены (по точному совпадению позы) */
export function detectOppGuard(scene: Scene): string | null {
  const opp = scene.frames[0]?.opp
  if (!opp) return null
  // Ochs слева — та же стойка с другой стороны
  if (same(opp, G.ochsLeft)) return 'ochs'
  for (const [id, g] of Object.entries(GUARD_POSE)) if (same(opp, inGuard(g))) return id
  return null
}

/**
 * Та же сцена, но противник стоит в другой стойке: заменяются все кадры, где он стоял в исходной стойке.
 * Ответные движения противника (защита, отбитый клинок) остаются — они переходят из новой стойки.
 */
export function withOppGuard(scene: Scene, guard: string | null): Scene {
  const from = detectOppGuard(scene)
  if (!guard || !from || guard === from || !GUARD_POSE[guard]) return scene
  const start = scene.frames[0].opp!
  const next = inGuard(GUARD_POSE[guard])
  // Если в той же стойке стоит и сам боец, её название в подписи — про него
  const mine = scene.frames.some((f) => same(f.me, inGuard(GUARD_POSE[from])))
  const frames: Frame[] = scene.frames.map((f) => {
    // Название стойки противника меняется во всех подписях («из Alber не успеть» → «из Ochs…»)
    const caption = mine ? f.caption : f.caption?.split(GUARD_NAME[from]).join(GUARD_NAME[guard])
    if (!f.opp || !same(f.opp, start)) return { ...f, caption }
    return { ...f, opp: next, caption }
  })
  return { ...scene, frames }
}

/** Меньше этого зазора клинок на вид лежит на цели, метры */
const TOUCH = 0.05

/** Достаёт ли показанный удар до цели, если противник стоит в этой стойке: по рукам над головой снизу не попасть */
export function reaches(scene: Scene, guard: string): boolean {
  const { distance = DEFAULT_DISTANCE } = scene
  // Шаги на касание не влияют: хватает самих кадров с ударом
  const hits = withOppGuard(scene, guard).frames.filter((f) => f.hit === 'me' && f.opp && !f.noReach)
  return layoutScene({ distance, fixed: true, frames: hits }).frames.every(
    (f) => hitGap(f.me, f.opp!, distance, f.zone ?? 'head') < TOUCH
  )
}
