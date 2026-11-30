import type { Scene } from '../types'
import { guardScenes } from './guards'
import { strikeScenes } from './strikes'
import { actionScenes } from './actions'
import { muehleScenes } from './muehle'
import { fioreScenes } from './fiore'
import { feintScenes } from './feints'
import { footworkScenes } from './footwork'

/** Анимации по id термина */
export const scenes: Record<string, Scene> = {
  ...guardScenes,
  ...strikeScenes,
  ...actionScenes,
  ...muehleScenes,
  ...fioreScenes,
  ...feintScenes,
  ...footworkScenes
}
