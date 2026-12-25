/** Числовая проверка поз: углы суставов, хват, опора, попадание, рывки между кадрами */
import { DEG, dot, len, sub } from '@/fencing/math'
import { distanceOf } from '@/fencing/layout'
import { reachGap } from '@/fencing/render'
import { BODY, solveSkeleton, type Skeleton } from '@/fencing/rig'
import { samplePose, sceneDuration } from '@/fencing/timeline'
import { leftLoad, standingLoad } from '@/fencing/weight'
import type { Pose, Scene, Vec3 } from '@/fencing/types'
import { allIds, getScene, shots, type Job } from './scene'

export { allIds }

const angle = (a: Vec3, b: Vec3) => Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (len(a) * len(b) || 1)))) / DEG
const joint = (a: Vec3, j: Vec3, b: Vec3) => Math.round(angle(sub(a, j), sub(b, j)))
const cm = (m: number) => Math.round(m * 100)

function closest(a0: Vec3, a1: Vec3, b0: Vec3, b1: Vec3) {
  const at = (a: Vec3, b: Vec3, t: number) => a.map((v, i) => v + (b[i] - v) * t) as Vec3
  let best = Infinity
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) best = Math.min(best, len(sub(at(a0, a1, i / 60), at(b0, b1, j / 60))))
  return best
}

function figure(sk: Skeleton, p: Pose, lift: [number, number]) {
  return {
    elbowL: joint(sk.shoulderL, sk.elbowL, sk.wristL),
    elbowR: joint(sk.shoulderR, sk.elbowR, sk.wristR),
    kneeL: joint(sk.hipL, sk.kneeL, sk.footL),
    kneeR: joint(sk.hipR, sk.kneeR, sk.footR),
    // Угол между продолжением предплечья и клинком
    foreBladeL: Math.round(angle(sub(sk.wristL, sk.elbowL), sk.dir)),
    foreBladeR: Math.round(angle(sub(sk.wristR, sk.elbowR), sk.dir)),
    // Путь тела: таз и стопы вперёд (x), подъём стоп при шаге
    pelvisXCm: cm(p.pelvis[0]),
    footXCm: [cm(p.lf[0]), cm(p.rf[0])],
    footLiftCm: [cm(lift[0]), cm(lift[1])],
    lean: Math.round(p.lean),
    gripGapCm: cm(reachGap(p)),
    // Стопа не дотянулась до своей точки — нога короче, чем требует поза
    footGapCm: cm(Math.max(len(sub(sk.footL, [p.lf[0], BODY.footY + lift[0], p.lf[1]])), len(sub(sk.footR, [p.rf[0], BODY.footY + lift[1], p.rf[1]])))),
    hiltShiftCm: cm(len(sub(sk.hilt, p.hilt)))
  }
}

export function metrics(id: string, job: Pick<Job, 'guard' | 'mistake' | 'mid'>) {
  const scene: Scene = getScene(id, job)
  const dist = distanceOf(scene)
  const world = (p: Vec3): Vec3 => [dist - p[0], p[1], -p[2]]
  const rows: Record<string, unknown>[] = []
  for (const s of shots(scene, job.mid)) {
    const p = samplePose(scene, s.time)
    const me = solveSkeleton(p.me, p.meLift)
    const opp = p.opp ? solveSkeleton(p.opp, p.oppLift) : null
    const f = scene.frames[p.frame]
    const extra: Record<string, unknown> = {}
    if (opp) {
      extra.bladesCm = cm(closest(me.hilt, me.tip, world(opp.hilt), world(opp.tip)))
      extra.tipToHeadCm = cm(len(sub(me.tip, world(opp.head))))
      extra.tipToChestCm = cm(len(sub(me.tip, world(opp.chest))))
      extra.oppTipToHeadCm = cm(len(sub(world(opp.tip), me.head)))
    }
    const mark = `${f.hit ? ` hit=${f.hit}` : ''}${f.bind ? ' bind' : ''}`
    rows.push({ shot: s.label + mark, who: 'me', ...figure(me, p.me, p.meLift), leftLoad: Math.round((s.label.startsWith('кадр') ? standingLoad(p.me) : leftLoad(scene, s.time)) * 100), ...extra })
    if (opp && p.opp) rows.push({ shot: s.label, who: 'opp', ...figure(opp, p.opp, p.oppLift) })
  }
  // Рывки: самое большое смещение сустава за 1/60 с
  const jumps: Record<string, { cm: number; at: number }> = {}
  for (const who of ['me', 'opp'] as const) {
    let prev: Skeleton | null = null
    for (let t = 0; t < sceneDuration(scene); t += 1 / 60) {
      const p = samplePose(scene, t)
      const pose = p[who]
      if (!pose) break
      const sk = solveSkeleton(pose, who === 'me' ? p.meLift : p.oppLift)
      if (prev)
        for (const j of ['elbowL', 'elbowR', 'kneeL', 'kneeR'] as const) {
          const d = len(sub(sk[j], prev[j])) * 100
          const key = `${who}.${j}`
          if (d > (jumps[key]?.cm ?? 0)) jumps[key] = { cm: Math.round(d * 10) / 10, at: Math.round(t * 100) / 100 }
        }
      prev = sk
    }
  }
  return { id, rows, jumps }
}
