import { scenes } from '@/fencing/scenes'
import { sceneFor } from '@/fencing/variants'
import { mistakeScene } from '@/fencing/mistakes'
import { segmentsOf } from '@/fencing/timeline'
import type { MistakeKind, Scene } from '@/fencing/types'

export interface Job {
  ids: string[]
  views: string[]
  render: '2d' | '3d' | 'model'
  mid: boolean
  guard?: string
  mistake?: string
  zoom?: number
}
export interface Shot {
  time: number
  label: string
  caption: string
}

export const allIds = () => Object.keys(scenes)

/** Сцена в том виде, в каком её показывает приложение: с выбранной стойкой и ошибкой */
export function getScene(id: string, job: Pick<Job, 'guard' | 'mistake'>): Scene {
  const base = job.guard ? sceneFor(id, job.guard) : scenes[id]
  if (!base) throw new Error(`Нет сцены «${id}»`)
  if (!job.mistake) return base
  const [kind, at = 'power'] = job.mistake.split('@')
  return mistakeScene(base, kind as MistakeKind, at as 'guard' | 'power', kind)
}

/** Опорные кадры; mid — ещё и середины переходов */
export function shots(scene: Scene, mid: boolean): Shot[] {
  const out: Shot[] = []
  const { segs } = segmentsOf(scene)
  segs.forEach((s, i) => {
    if (i > 0 && s.to === 0) return // возврат в начало
    if (mid && s.move > 0) out.push({ time: s.start + s.move / 2, label: `→ ${s.to} (середина)`, caption: '' })
    // Без выдержки следующий переход начинается сразу: берём миг до него
    out.push({ time: s.start + s.move + (s.hold > 0.001 ? 0.001 : -0.0001), label: `кадр ${s.to}`, caption: scene.frames[s.to].caption ?? '' })
  })
  return out
}
