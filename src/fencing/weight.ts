import { DEG } from './math'
import { samplePose, sceneDuration } from './timeline'
import type { Pose, Scene } from './types'

/**
 * Нагрузка на ноги. Стоя вес делится по положению центра масс между стопами. В шаге он уходит
 * с ноги ещё до подъёма стопы и возвращается после касания: мгновенно человек вес не переносит.
 */

/** Выше этого стопа не опирается, метры */
const AIR = 0.015
/** За сколько секунд до подъёма нога начинает разгружаться */
const SHIFT = 0.18
/** За сколько секунд после касания нога принимает вес */
const LOAD = 0.25
/** Сколько ещё длится разгрузка после отрыва пятки, секунды; в коротком шаге — до его середины */
const ROLL = 0.1
/** С такого подъёма шаг полностью разгружает ногу, метры; ниже — подшаг почти скольжением */
const FULL = 0.045
const DT = 1 / 120

/** Доля веса на левой ноге, когда обе стопы на земле, 0…1 */
export function standingLoad(p: Pose): number {
  // Центр масс: таз, смещённый наклоном корпуса и вынесенными руками с мечом
  const com = p.pelvis[0] + Math.sin(p.lean * DEG) * 0.28 + (p.hilt[0] - p.pelvis[0]) * 0.08
  const span = p.lf[0] - p.rf[0]
  if (Math.abs(span) < 0.05) return 0.5
  return Math.min(1, Math.max(0, (com - p.rf[0]) / span))
}

/**
 * Промежутки, когда стопа в воздухе: начало и конец в секундах, наибольший подъём в метрах.
 * chained — сразу следом шагает другая нога
 */
type Air = { from: number; to: number; top: number; chained?: boolean }[]

const cache = new WeakMap<Scene, { air: [Air, Air]; total: number }>()

function airOf(scene: Scene) {
  const hit = cache.get(scene)
  if (hit) return hit
  const total = sceneDuration(scene)
  const air: [Air, Air] = [[], []]
  const up = [false, false]
  for (let t = 0; t < total; t += DT) {
    const { meLift } = samplePose(scene, t)
    for (const foot of [0, 1] as const) {
      const now = meLift[foot] > AIR
      if (now && !up[foot]) air[foot].push({ from: t, to: t, top: 0 })
      if (now) {
        const step = air[foot][air[foot].length - 1]
        step.to = t
        step.top = Math.max(step.top, meLift[foot])
      }
      up[foot] = now
    }
  }
  for (const foot of [0, 1] as const)
    for (const a of air[foot])
      a.chained = air[1 - foot].some((b) => [0, total].some((k) => b.from + k >= a.to - DT && b.from + k < a.to + SHIFT))
  const res = { air, total }
  cache.set(scene, res)
  return res
}

const smooth = (k: number) => {
  const c = Math.min(1, Math.max(0, k))
  return c * c * (3 - 2 * c)
}

/** Насколько нога разгружена шагом: 0 — стоит, 1 — в воздухе. Показ идёт от since до until: другие шаги не в счёт */
function unloaded(air: Air, total: number, t: number, since: number, until: number): number {
  let max = 0
  for (const { from, to, top, chained } of air) {
    const roll = Math.min(ROLL, (to - from) / 2)
    // Сцена зациклена: шаг в её начале чувствуется уже в конце
    for (const shift of [-total, 0, total]) {
      if (from + shift > until || to + shift < since) continue
      const s = t - shift
      // Показ начался перед самым шагом — готовиться к нему раньше было некогда
      const begin = since - shift <= from ? Math.max(from - SHIFT, since - shift) : from - SHIFT
      const off = smooth((s - begin) / (from + roll - begin))
      // При шагах подряд опора меняется почти без паузы: перенос начинается ещё на опускании стопы,
      // иначе он уложился бы в несколько сотых секунды — рывок, которого у человека не бывает
      const start = chained ? to - roll : to
      // К остановке вес уже распределён, как в самой стойке
      const on = smooth((s - start) / Math.min(LOAD, Math.max(0.05, until - shift - start)))
      max = Math.max(max, smooth(top / FULL) * Math.min(off, 1 - on))
    }
  }
  return max
}

/**
 * Доля веса на левой ноге бойца в момент time, 0…1. since и until — откуда сцена пошла и где остановится
 * (показ одного действия): в начале и в конце вес распределён, как в самой стойке.
 */
export function leftLoad(scene: Scene, time: number, since = -Infinity, until = Infinity): number {
  const { air, total } = airOf(scene)
  const t = ((time % total) + total) % total
  const loop = time - t
  const l = unloaded(air[0], total, t, since - loop, until - loop)
  const r = unloaded(air[1], total, t, since - loop, until - loop)
  const stand = (1 - l) * (1 - r)
  return (standingLoad(samplePose(scene, t).me) * stand + r) / (stand + l + r)
}
