import type { Pose, Scene } from './types'
import { pose } from './poses'

/**
 * Положение меча, подстроенное под дистанцию: чем ближе противник, тем выше
 * рукоять и круче клинок — иначе остриё упрётся ему в грудь.
 */
export function labPose(d: number): Pose {
  const k = Math.max(0, 1.9 - d)
  return pose({
    hilt: [0.33 - k * 0.14, 1.02 + k * 0.42, 0.08],
    pitch: Math.min(84, 30 + k * 78),
    yaw: -5
  })
}

/** Неподвижная сцена «два бойца на расстоянии d» */
export function distanceScene(d: number): Scene {
  const p = labPose(d)
  return { distance: d, poster: 0, frames: [{ me: p, opp: p }] }
}
