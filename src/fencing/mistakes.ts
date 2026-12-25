import type { Frame, Joint, MistakeKind, Pose, Scene } from './types'
import { hitGap } from './contact'
import { distanceOf, layoutScene } from './layout'
import { reachGap } from './render'
import { BODY, solveSkeleton } from './rig'
import { DEG, add, mul } from './math'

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

/** Меч придвигается к телу, пока руки не достанут до рукояти */
function withinReach(p: Pose): Pose {
  let q = p
  for (let d = 0.01; d <= 0.35 && reachGap(q) > 0.01; d += 0.01) q = shift(p, -d)
  return q
}

/** Руки толкают меч вдоль клинка, пока не выпрямятся: клинки остаются скрещены, кисти — на рукояти */
function lockedArms(p: Pose): Pose {
  const { dir } = solveSkeleton(p)
  let q = p
  for (let d = 0.01; d <= 0.45; d += 0.01) {
    const next = { ...p, hilt: add(p.hilt, mul(dir, d)) }
    if (reachGap(next) > 0.01) break
    q = next
  }
  return q
}

/** Клинок хоть где-то касается противника: иначе вспышка попадания врёт */
const lands = (me: Pose, opp: Pose, distance: number) =>
  (['head', 'arms', 'body'] as const).some((zone) => hitGap(me, opp, distance, zone) <= 0.03)

/** Искажает позу по типу ошибки; prev — поза предыдущего кадра, reach — запас на вытянутые руки */
function distort(kind: MistakeKind, me: Pose, prev: Pose, reach: number): Pose {
  const dx = me.pelvis[0] - prev.pelvis[0]
  const dz = me.pelvis[2] - prev.pelvis[2]
  const stay = (p: Pose): Pose => ({
    ...p,
    pelvis: [prev.pelvis[0], p.pelvis[1], prev.pelvis[2]],
    lf: prev.lf,
    rf: prev.rf
  })
  // Насколько меч не доходит без шага: вытянутые руки добавить почти ничего не могут
  const behind = (share: number, max: number) => -dx + Math.max(-max, Math.min(max, dx * share))
  switch (kind) {
    case 'noStep':
      // Ноги и таз остались на месте, руки тянутся сами — удар не достаёт
      return withinReach({ ...shift(stay(me), behind(0.2, 0.03), -dz), torsoYaw: (me.torsoYaw + prev.torsoYaw) / 2 })
    case 'leanNoStep':
      return withinReach({ ...shift(stay(me), behind(0.6, 0.15), -dz), lean: me.lean + 18 })
    case 'brokenWrist':
      return { ...me, pitch: me.pitch - 32 }
    case 'waistBend': {
      const y = me.hilt[1] - 0.12
      // Остриё, опущенное к земле, не уходит под пол: клинок поднимается на столько, на сколько опустились руки
      const low = Math.asin(Math.max(-1, (0.02 - y) / BODY.blade)) / DEG
      return { ...me, lean: me.lean + 24, hilt: [me.hilt[0] + 0.05, y, me.hilt[2]], pitch: Math.max(me.pitch, low) }
    }
    case 'straightArms':
      return lockedArms(me)
    case 'swordBehind':
      return { ...me, hilt: [me.hilt[0] - 0.12, me.hilt[1] + 0.06, me.hilt[2]], pitch: me.pitch + 25 }
    case 'armsHanging':
      return { ...me, hilt: [me.hilt[0] + 0.18, me.hilt[1] + 0.04, me.hilt[2]] }
    case 'leanBack':
      // Меч уходит вместе с корпусом — укол не долетает
      return withinReach({ ...me, pelvis: [me.pelvis[0] - 0.12, me.pelvis[1], me.pelvis[2]], lean: me.lean - 12 })
    case 'shoulderMill':
      return { ...me, hilt: [me.hilt[0] - 0.06, me.hilt[1] + 0.22, me.hilt[2]] }
    case 'bentArms':
      // Стоим там же, где правильный удар на вытянутых руках, но руки согнуты:
      // меч ближе к телу на ту же величину — и не достаёт
      return shift(me, -reach)
  }
}

/** Кадры, в которых видна ошибка */
function targets(scene: Scene, kind: MistakeKind, at: MistakeAt): number[] {
  const f = scene.frames
  if (kind === 'shoulderMill') return f.map((_, i) => i).filter((i) => i > 0)
  if (at === 'guard') return f.length > 2 ? [1] : [0]
  // На прямых руках принимают чужой клинок, а сам удар и должен кончаться на вытянутых
  if (kind === 'straightArms') {
    const bind = f.findIndex((x) => x.bind)
    if (bind >= 0) return [bind]
  }
  const hits = f.map((x, i) => (i > 0 && (x.hit === 'me' || x.hit === 'both') ? i : -1)).filter((i) => i > 0)
  // Попадание после новой связки — уже другое действие: ошибка в ударе к нему не относится
  if (hits.length) return hits.filter((i) => !f.slice(hits[0] + 1, i).some((x) => x.bind))
  const binds = f.map((x, i) => (i > 0 && x.bind ? i : -1)).filter((i) => i > 0)
  if (binds.length) return [binds[0]]
  return [f.length - 1]
}

/** Та же сцена, но с показанной ошибкой и подсветкой перегруженных суставов */
export function mistakeScene(source: Scene, kind: MistakeKind, at: MistakeAt, label: string): Scene {
  // Ошибка накладывается на уже расставленные шаги: так видно отличие от правильного приёма
  const scene = layoutScene(source)
  const distance = distanceOf(source)
  const idx = new Set(targets(scene, kind, at))
  // Без шага: если сам удар стоит на месте, ошибка показывается с того кадра, где шаг был сделан
  const stepless = kind === 'noStep' || kind === 'leanNoStep'
  const start = new Map<number, number>()
  if (stepless) {
    const steps = (i: number) => {
      const [a, b] = [scene.frames[i - 1].me, scene.frames[i].me]
      return Math.max(Math.abs(a.lf[0] - b.lf[0]), Math.abs(a.rf[0] - b.rf[0])) > 0.2
    }
    for (const i of [...idx]) {
      let s = i
      while (s > 1 && !steps(s)) s--
      if (s < 1 || !steps(s)) continue
      for (let k = s; k <= i; k++) {
        idx.add(k)
        start.set(k, s)
      }
    }
  }
  const frames: Frame[] = scene.frames.map((f, i) => {
    if (!idx.has(i)) return f
    const prev = scene.frames[Math.max(0, (start.get(i) ?? i) - 1)].me
    const me = distort(kind, f.me, prev, f.reach ?? 0)
    return {
      ...f,
      me,
      strain: STRAIN[kind],
      // С ошибкой удар может не достать — тогда и вспышки нет
      hit: f.hit === 'me' && f.opp && !lands(me, f.opp, distance) ? undefined : f.hit,
      bind: stepless ? undefined : f.bind,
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
