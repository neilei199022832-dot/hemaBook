import type { Frame, Joint, MistakeKind, Pose, Scene } from './types'
import { extendArms } from './reach'

/** Где показать ошибку: в стойке (кадр 1 сцены стойки) или в силовом кадре удара */
export type MistakeAt = 'guard' | 'power'

const STRAIN: Record<MistakeKind, Joint[]> = {
  noStep: ['shoulderL', 'shoulderR'],
  brokenWrist: ['wristL', 'wristR'],
  leanNoStep: ['lowBack'],
  waistBend: ['lowBack'],
  straightArms: ['elbowL', 'elbowR'],
  swordBehind: ['shoulderL', 'shoulderR'],
  armsHanging: ['shoulderL', 'shoulderR'],
  leanBack: ['lowBack'],
  shoulderMill: ['shoulderL', 'shoulderR'],
  bentArms: ['elbowL', 'elbowR']
}

const shift = (p: Pose, dx: number, dz = 0): Pose => ({
  ...p,
  hilt: [p.hilt[0] + dx, p.hilt[1], p.hilt[2] + dz]
})

/** Искажает позу по типу ошибки; prev — поза предыдущего кадра */
function distort(kind: MistakeKind, me: Pose, prev: Pose): Pose {
  const dx = me.pelvis[0] - prev.pelvis[0]
  const dz = me.pelvis[2] - prev.pelvis[2]
  const stay = (p: Pose): Pose => ({
    ...p,
    pelvis: [prev.pelvis[0], p.pelvis[1], prev.pelvis[2]],
    lf: prev.lf,
    rf: prev.rf
  })
  switch (kind) {
    case 'noStep':
      // Ноги и таз остались на месте, руки тянутся сами — удар не достаёт
      return { ...shift(stay(me), -dx * 0.8, -dz), torsoYaw: (me.torsoYaw + prev.torsoYaw) / 2 }
    case 'leanNoStep':
      return { ...shift(stay(me), -dx * 0.4, -dz), lean: me.lean + 18 }
    case 'brokenWrist':
      return { ...me, pitch: me.pitch - 32 }
    case 'waistBend':
      return { ...me, lean: me.lean + 24, hilt: [me.hilt[0] + 0.05, me.hilt[1] - 0.12, me.hilt[2]] }
    case 'straightArms':
      return shift(me, 0.17)
    case 'swordBehind':
      return { ...me, hilt: [me.hilt[0] - 0.12, me.hilt[1] + 0.06, me.hilt[2]], pitch: me.pitch + 25 }
    case 'armsHanging':
      return { ...me, hilt: [me.hilt[0] + 0.18, me.hilt[1] + 0.04, me.hilt[2]] }
    case 'leanBack':
      return { ...me, pelvis: [me.pelvis[0] - 0.12, me.pelvis[1], me.pelvis[2]], lean: me.lean - 12 }
    case 'shoulderMill':
      return { ...me, hilt: [me.hilt[0] - 0.06, me.hilt[1] + 0.22, me.hilt[2]] }
    case 'bentArms': {
      // Стоим там же, где правильный удар на вытянутых руках, но руки согнуты:
      // меч ближе к телу на ту же величину — и не достаёт
      const ext = extendArms(me)
      const d = me.pelvis[0] - ext.pelvis[0]
      return { ...ext, hilt: [ext.hilt[0] - d, ext.hilt[1], ext.hilt[2]] }
    }
  }
}

/** Кадры, в которых видна ошибка */
function targets(scene: Scene, kind: MistakeKind, at: MistakeAt): number[] {
  const f = scene.frames
  if (kind === 'shoulderMill') return f.map((_, i) => i).filter((i) => i > 0)
  if (at === 'guard') return f.length > 2 ? [1] : [0]
  const hits = f.map((x, i) => (i > 0 && (x.hit === 'me' || x.hit === 'both') ? i : -1)).filter((i) => i > 0)
  if (hits.length) return hits
  const binds = f.map((x, i) => (i > 0 && x.bind ? i : -1)).filter((i) => i > 0)
  if (binds.length) return [binds[0]]
  return [f.length - 1]
}

/** Та же сцена, но с показанной ошибкой и подсветкой перегруженных суставов */
export function mistakeScene(scene: Scene, kind: MistakeKind, at: MistakeAt, label: string): Scene {
  const idx = new Set(targets(scene, kind, at))
  const frames: Frame[] = scene.frames.map((f, i) => {
    if (!idx.has(i)) return f
    const prev = scene.frames[Math.max(0, i - 1)].me
    // Без шага или на согнутых руках удар не достаёт — попадания нет
    const short = kind === 'noStep' || kind === 'leanNoStep' || kind === 'bentArms'
    return {
      ...f,
      me: distort(kind, f.me, prev),
      strain: STRAIN[kind],
      hit: short && f.hit === 'me' ? undefined : f.hit,
      noReach: kind === 'bentArms' || f.noReach,
      caption: `Ошибка: ${label}`
    }
  })
  return { ...scene, frames }
}

/** Доля веса на передней ноге, 0…1. lift — подъём стоп (шаг): поднятая нога веса не несёт */
export function frontWeight(p: Pose, lift: [number, number]): number {
  const leftFront = p.lf[0] >= p.rf[0]
  const [front, back] = leftFront ? [p.lf, p.rf] : [p.rf, p.lf]
  const [liftFront, liftBack] = leftFront ? lift : [lift[1], lift[0]]
  if (liftFront > 0.015) return 0
  if (liftBack > 0.015) return 1
  // Центр масс: таз, смещённый наклоном корпуса и вынесенными руками с мечом
  const com = p.pelvis[0] + Math.sin((p.lean * Math.PI) / 180) * 0.28 + (p.hilt[0] - p.pelvis[0]) * 0.08
  const span = front[0] - back[0]
  if (span < 0.05) return 0.5
  return Math.min(1, Math.max(0, (com - back[0]) / span))
}
