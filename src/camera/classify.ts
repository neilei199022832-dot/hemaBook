/**
 * Распознавание стоек и видов удара по положению рук.
 * Меча камера не видит, поэтому стойка определяется по тому, где кисти
 * относительно головы, плеч и таза, и насколько выпрямлены руки.
 */
import type { FrameMetrics, StrikeAnalysis } from './analyze'

export type GuardKey = 'vomTag' | 'ochs' | 'pflug' | 'alber' | 'langort' | 'zornhut' | 'nebenhut'

export const GUARD_INFO: Record<GuardKey, { name: string; ru: string; hint: string; term: string }> = {
  vomTag: { name: 'Vom Tag', ru: 'С крыши', hint: 'руки над головой', term: 'vom-tag' },
  ochs: { name: 'Ochs', ru: 'Бык', hint: 'руки у головы, впереди лица', term: 'ochs' },
  pflug: { name: 'Pflug', ru: 'Плуг', hint: 'руки у пояса, локти согнуты', term: 'pflug' },
  alber: { name: 'Alber', ru: 'Дурак', hint: 'руки внизу и почти прямые', term: 'alber' },
  langort: { name: 'Langort', ru: 'Длинное острие', hint: 'руки вытянуты вперёд', term: 'langort' },
  zornhut: { name: 'Zornhut', ru: 'Стойка гнева', hint: 'руки у плеча, меч за спиной', term: 'zornhut' },
  nebenhut: { name: 'Nebenhut', ru: 'Боковая стойка', hint: 'руки внизу у заднего бедра', term: 'nebenhut' }
}

/** Ведущая (лучше видимая и более прямая) рука */
export const leadElbow = (m: FrameMetrics) => {
  const arms = [
    { a: m.elbowL, v: m.visL },
    { a: m.elbowR, v: m.visR }
  ].filter((x) => x.v > 0.4)
  return arms.length ? Math.max(...arms.map((x) => x.a)) : Math.max(m.elbowL, m.elbowR)
}

/**
 * На какую стойку похоже; null — между стойками.
 * Главные признаки — высота кистей и направление рукояти (линия от кисти к кисти):
 * в Vom Tag клинок смотрит вверх, в Zornhut и Nebenhut — назад, в Alber — вниз,
 * в Pflug — вперёд-вверх от пояса, в Ochs — вперёд от головы.
 */
export function readGuard(m: FrameMetrics): GuardKey | null {
  const elbow = leadElbow(m)
  const high = m.headUp > 0.03
  const shoulder = !high && m.up > -0.08
  const chest = !high && !shoulder && m.hipUp > 0.2
  const low = m.hipUp <= 0.2
  const reliable = m.handsGap >= 0.05
  const extended = m.fwd >= 0.28 && elbow >= 145

  if (reliable) {
    const b = m.blade
    if (Math.abs(b) > 115) return high || shoulder ? 'zornhut' : low ? 'nebenhut' : null
    if (b >= 60) return high || shoulder ? 'vomTag' : null
    if (b >= -35) {
      if (high) return 'vomTag'
      if (shoulder) return extended ? 'langort' : 'ochs'
      if (chest) return extended ? 'langort' : 'pflug'
      return 'pflug'
    }
    // Клинок вниз
    if (high || shoulder) return 'ochs'
    if (low) return 'alber'
    return null
  }

  // Кисти слились — направление рукояти не определить, судим по высоте
  if (high) return 'vomTag'
  if (shoulder) return extended ? 'langort' : m.fwd >= 0.04 ? 'ochs' : 'zornhut'
  if (chest) return extended ? 'langort' : 'pflug'
  if (m.fwd < -0.05) return 'nebenhut'
  return elbow >= 140 ? 'alber' : 'pflug'
}

export type StrikeKind = 'above' | 'below' | 'thrust' | 'zwerch'

export const STRIKE_KIND_LABEL: Record<StrikeKind, string> = {
  above: 'удар сверху',
  below: 'удар снизу',
  thrust: 'укол',
  zwerch: 'горизонтальный удар'
}

/** Какой вид удара засчитывается для приёма учебника */
export const STRIKE_KIND: Record<string, StrikeKind[]> = {
  oberhau: ['above'],
  zornhau: ['above'],
  // Удар по темени заканчивается с высоко поднятыми руками
  scheitelhau: ['above', 'zwerch'],
  // Krumphau бьёт сверху, но кисти часто заканчивают высоко, как в поперечном
  krumphau: ['above', 'zwerch'],
  fendente: ['above'],
  unterhau: ['below'],
  sottano: ['below'],
  stich: ['thrust'],
  punta: ['thrust'],
  zwerchhau: ['zwerch']
}

/** Разница углов с учётом перехода через ±180° */
const turn = (a: number, b: number) => ((b - a + 540) % 360) - 180

/**
 * Вид удара. Главный признак — поворот рукояти: при ударе клинок
 * проворачивается больше чем на четверть круга, при уколе остриё
 * всё время смотрит вперёд. Направление поворота и путь кистей
 * говорят, сверху удар или снизу.
 */
export function strikeKind(r: StrikeAnalysis): StrikeKind | null {
  if (!r.found) return null
  const ms = r.metrics
  const hit = ms[r.hit]
  const from = ms[r.onset]
  const seg = ms.filter((m) => m.t >= from.t - 0.15 && m.t <= hit.t)
  if (!seg.length) return null

  // Поворот рукояти по кадрам (кисти рядом — направление шумит, такие кадры пропускаем)
  let rotation = 0
  let prev: number | null = null
  for (const m of seg) {
    if (m.handsGap < 0.035) continue
    if (prev !== null) rotation += turn(prev, m.blade)
    prev = m.blade
  }
  const highest = seg.reduce((a, b) => (b.up > a.up ? b : a))
  const lowest = seg.reduce((a, b) => (b.up < a.up ? b : a))
  const fromAbove = highest.up - hit.up
  const fromBelow = hit.up - lowest.up
  const forward = hit.fwd - Math.min(...seg.map((m) => m.fwd))

  // Горизонтальный удар: в конце кисти остаются на уровне головы
  if (hit.headUp > -0.04 && hit.reach > 0.75 && fromAbove < 0.2) return 'zwerch'
  // Укол: остриё почти не поворачивается, кисти идут вперёд
  if (Math.abs(rotation) < 55 && forward >= 0.08 && Math.max(fromAbove, fromBelow) < 0.3) return 'thrust'
  // Удар: клинок падает вперёд-вниз (поворот по часовой при взгляде сбоку) или поднимается снизу
  if (fromAbove >= 0.12 && fromAbove >= fromBelow) return 'above'
  if (fromBelow >= 0.12) return 'below'
  if (rotation <= -55) return 'above'
  if (rotation >= 55) return 'below'
  return forward >= 0.08 ? 'thrust' : null
}
