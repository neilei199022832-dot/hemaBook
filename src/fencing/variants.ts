import type { Frame, Pose, Scene } from './types'
import { inGuard, oppIdle, pose, type GuardName } from './poses'
import { scenes } from './scenes'

/**
 * Варианты сцены приёма из разных исходных стоек.
 * Базовая сцена показывает приём из одной стойки; здесь стартовая стойка подменяется
 * выбранной, а действие приёма остаётся тем же — движок сам строит переход.
 */

/** id стойки в учебнике → поза движка */
export const GUARD_POSE: Record<string, GuardName> = {
  neutral: 'neutral',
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
  neutral: 'средней стойке',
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
  /** Своя сборка сцены, когда простой подмены стойки недостаточно */
  build?: (guard: string) => Scene
}

const D = 2.3
const same = (a: Pose, b: Pose) => JSON.stringify(a) === JSON.stringify(b)

/** Укол из конкретной стойки */
function stichFrom(guard: string): Scene {
  const thrust: Record<string, Pose> = {
    ochs: pose({ x: 0.42, hilt: [0.6, 1.55, 0.08], pitch: -7, yaw: -4, lean: 12, torsoYaw: 14 }),
    pflug: pose({ x: 0.42, hilt: [0.6, 1.22, 0.06], pitch: 12, yaw: -4, lean: 12, torsoYaw: 12 }),
    langort: pose({ x: 0.45, hilt: [0.66, 1.42, 0.02], pitch: -5, lean: 14, torsoYaw: 4 })
  }
  const caption: Record<string, string> = {
    ochs: 'Верхний укол из Ochs — прямо с шагом',
    pflug: 'Нижний укол из Pflug — снизу вверх в грудь или лицо',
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
  const thrust =
    guard === 'ochs'
      ? pose({ x: 0.48, hilt: [0.62, 1.5, 0.06], pitch: -6, yaw: -4, lean: 14, torsoYaw: 14 })
      : pose({ x: 0.48, hilt: [0.62, 1.2, 0.06], pitch: 9, yaw: -4, lean: 14, torsoYaw: 10 })
  return {
    distance: D,
    poster: 2,
    frames: [
      { me: g, opp: oppIdle(), hold: 0.6, caption: `Ждём в ${GUARD_NAME[guard]}, остриё на противнике` },
      { me: g, opp: inGuard('zornhut'), dur: 0.55, hold: 0.05, caption: 'Противник начинает большой замах…' },
      { me: thrust, opp: inGuard('zornhut'), dur: 0.3, hold: 1, hit: 'me', caption: '…и получает укол в открытое отверстие' }
    ]
  }
}

const SPECS: Record<string, VariantSpec> = {
  oberhau: { defaultGuard: 'vom-tag', startIndex: 1 },
  mittelhau: { startIndex: 1 },
  unterhau: { defaultGuard: 'wechsel', startIndex: 1 },
  zornhau: { defaultGuard: 'vom-tag', startIndex: 0 },
  versetzen: { startIndex: 0 },
  absetzen: { defaultGuard: 'pflug', startIndex: 0 },
  stich: { startIndex: 0, build: stichFrom },
  ansetzen: { defaultGuard: 'pflug', startIndex: 0, build: ansetzenFrom },
  // Фиоре
  fendente: { defaultGuard: 'posta-di-donna', startIndex: 1 },
  sottano: { defaultGuard: 'tutta-porta-di-ferro', startIndex: 1 },
  punta: { defaultGuard: 'posta-breve', startIndex: 1 }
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
  if (spec.build) return spec.build(guard)

  const start = base.frames[spec.startIndex].me
  const g = inGuard(GUARD_POSE[guard])
  const frames: Frame[] = base.frames.map((f, i) => {
    if (i < spec.startIndex || !same(f.me, start)) return f
    return i === spec.startIndex
      ? { ...f, me: g, caption: `Исходная стойка — ${GUARD_NAME[guard]}` }
      : { ...f, me: g }
  })
  return { ...base, frames }
}

// ── Стойка противника ────────────────────────────────────────────────

/** В какой стойке противник стоит в начале сцены (по точному совпадению позы) */
export function detectOppGuard(scene: Scene): string | null {
  const opp = scene.frames[0]?.opp
  if (!opp) return null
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
  const oldName = GUARD_NAME[from]
  const newName = GUARD_NAME[guard]
  const frames: Frame[] = scene.frames.map((f) => {
    // Название стойки противника меняется во всех подписях («из Alber не успеть» → «из Ochs…»)
    const caption = f.caption && oldName && newName ? f.caption.split(oldName).join(newName) : f.caption
    if (!f.opp || !same(f.opp, start)) return { ...f, caption }
    return { ...f, opp: next, caption }
  })
  return { ...scene, frames }
}
