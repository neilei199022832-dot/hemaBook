/** Проверка с порогами: кисти, рывки локтей и рукояти, хват и опора во всех кадрах сцены, включая переходы; касание — в опорных кадрах */
import { hitGap } from '@/fencing/contact'
import { distanceOf } from '@/fencing/layout'
import { len, sub } from '@/fencing/math'
import { reachGap } from '@/fencing/render'
import { BODY, solveSkeleton, wristAngle, type Skeleton } from '@/fencing/rig'
import { samplePose, sceneDuration } from '@/fencing/timeline'
import type { Pose, Scene, Vec3 } from '@/fencing/types'
import { allIds, getScene, shots } from './scene'

export { allIds }

const FPS = 60
const LIMITS = {
  /** Угол между продолжением предплечья и клинком, градусы */
  wrist: 125,
  /** Смещение локтя или рукояти за 1/60 с, см */
  jump: 20,
  /** Кисть не достаёт до рукояти, стопа — до своей точки, см */
  gap: 2,
  /** Кадр с попаданием: клинок не дошёл до своей зоны (`zone`), см */
  hit: 0,
  /** Кадр со связкой: расстояние между клинками, см */
  bind: 4
}
type Rule = keyof typeof LIMITS

/** Известные отступления: причина обязательна, хуже max — уже ошибка. Новые добавлять, только если поправить позу нельзя */
const KNOWN: Record<string, Partial<Record<Rule, { max: number; why: string }>>> = {
  muehle: { wrist: { max: 160, why: 'клинок уходит за спину: в мельнице хват раскрывается, а движок рисует сжатый кулак' } },
  doppelfehler: {
    wrist: { max: 140, why: 'клинок за четверть секунды проносится над головой, и руки меняются местами' },
    jump: { max: 34, why: 'локти быстро меняются местами, когда клинок проходит над головой' }
  }
}

export interface Problem {
  rule: Rule
  what: string
  value: number
  limit: number
  at: number
  known?: string
}

/** Расстояние между клинками, см */
function bladesGap(a: Skeleton, b: Skeleton, distance: number) {
  const world = (p: Vec3): Vec3 => [distance - p[0], p[1], -p[2]]
  const at = (from: Vec3, to: Vec3, t: number) => from.map((v, i) => v + (to[i] - v) * t) as Vec3
  const [hilt, tip] = [world(b.hilt), world(b.tip)]
  let best = Infinity
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) best = Math.min(best, len(sub(at(a.hilt, a.tip, i / 60), at(hilt, tip, j / 60))))
  return best * 100
}

/** Касание: удар доходит до цели, клинки в связке сходятся */
function contacts(scene: Scene, test: (rule: Rule, what: string, value: number, at: number) => void) {
  const distance = distanceOf(scene)
  for (const shot of shots(scene, false)) {
    const s = samplePose(scene, shot.time)
    const f = scene.frames[s.frame]
    if (!s.opp) continue
    const zone = f.zone ?? 'head'
    if (f.hit === 'me' || f.hit === 'both') test('hit', `me: удар не дошёл до цели, кадр ${s.frame}`, hitGap(s.me, s.opp, distance, zone) * 100, shot.time)
    if (f.hit === 'opp' || f.hit === 'both') test('hit', `opp: удар не дошёл до цели, кадр ${s.frame}`, hitGap(s.opp, s.me, distance, zone) * 100, shot.time)
    if (f.bind) test('bind', `клинки в связке не касаются, кадр ${s.frame}`, bladesGap(solveSkeleton(s.me, s.meLift), solveSkeleton(s.opp, s.oppLift), distance), shot.time)
  }
}

/** Худшее значение каждого нарушения в сцене */
export function check(id: string): Problem[] {
  const scene = getScene(id, {})
  const worst = new Map<string, Problem>()
  const test = (rule: Rule, what: string, value: number, at: number) => {
    const old = worst.get(what)
    if (value <= LIMITS[rule] || (old && old.value >= value)) return
    const known = KNOWN[id]?.[rule]
    worst.set(what, { rule, what, value: Math.round(value), limit: LIMITS[rule], at: Math.round(at * 100) / 100, known: known && value <= known.max ? known.why : undefined })
  }
  const prev: Partial<Record<'me' | 'opp', Skeleton>> = {}
  const figure = (who: 'me' | 'opp', p: Pose, lift: [number, number], t: number, moving: boolean) => {
    const sk = solveSkeleton(p, lift)
    const was = prev[who]
    const when = moving ? ' в переходе' : ''
    test('wrist', `${who}: левая кисть${when}`, wristAngle(sk.elbowL, sk.wristL, sk.dir), t)
    test('wrist', `${who}: правая кисть${when}`, wristAngle(sk.elbowR, sk.wristR, sk.dir), t)
    if (was) {
      test('jump', `${who}: рывок рукояти`, len(sub(sk.hilt, was.hilt)) * 100, t)
      test('jump', `${who}: рывок левого локтя`, len(sub(sk.elbowL, was.elbowL)) * 100, t)
      test('jump', `${who}: рывок правого локтя`, len(sub(sk.elbowR, was.elbowR)) * 100, t)
    }
    test('gap', `${who}: кисть не на рукояти`, reachGap(p) * 100, t)
    test('gap', `${who}: левая стопа не достаёт`, len(sub(sk.footL, [p.lf[0], BODY.footY + lift[0], p.lf[1]])) * 100, t)
    test('gap', `${who}: правая стопа не достаёт`, len(sub(sk.footR, [p.rf[0], BODY.footY + lift[1], p.rf[1]])) * 100, t)
    prev[who] = sk
  }
  const frames = Math.ceil(sceneDuration(scene) * FPS)
  for (let i = 0; i < frames; i++) {
    const s = samplePose(scene, i / FPS)
    const moving = s.sinceArrival < 0
    figure('me', s.me, s.meLift, i / FPS, moving)
    if (s.opp) figure('opp', s.opp, s.oppLift, i / FPS, moving)
  }
  contacts(scene, test)
  return [...worst.values()]
}
