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
      // Руки высоко, а остриё смотрит вперёд, на противника, — это Ochs, а не Vom Tag
      if (high) return b >= 30 ? 'vomTag' : 'ochs'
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
/**
 * Поворот рукояти за время удара, градусы (+ против часовой при взгляде сбоку, то есть остриё вверх).
 * null — кисти почти всё время слиты и направление не понять.
 * Кадры, где кисти рядом, пропускаем: там направление шумит. Скачок больше 100° за кадр
 * (≈3000°/с) рука сделать не может — это модель перепутала левую и правую кисть, такой кадр тоже пропускаем.
 */
export function bladeRotation(seg: FrameMetrics[]): number | null {
  let rotation = 0
  let prev: number | null = null
  let used = 0
  let first = -1
  let last = -1
  seg.forEach((m, i) => {
    if (m.handsGap < 0.035) return
    if (prev !== null) {
      const d = turn(prev, m.blade)
      if (Math.abs(d) > 100) return
      rotation += d
    }
    prev = m.blade
    used++
    if (first < 0) first = i
    last = i
  })
  // Направление нужно видеть и в начале, и в конце движения: иначе поворот не измерить
  const n = seg.length
  // Лицом к камере линия между кистями идёт поперёк клинка — поворот по ней не виден
  if (seg.filter((m) => m.side).length < n / 2) return null
  const covered = first >= 0 && first <= n * 0.35 && last >= n * 0.65
  return covered && used >= Math.max(3, n * 0.4) ? rotation : null
}

/** Порог поворота рукояти: меньше — укол, больше — удар */
const TURN = 50

export function strikeKind(r: StrikeAnalysis): StrikeKind | null {
  if (!r.found) return null
  const ms = r.metrics
  const hit = ms[r.hit]
  const from = ms[r.onset]
  const seg = ms.filter((m) => m.t >= from.t - 0.15 && m.t <= hit.t)
  if (!seg.length) return null

  const rotation = bladeRotation(seg)
  const highest = seg.reduce((a, b) => (b.up > a.up ? b : a))
  const lowest = seg.reduce((a, b) => (b.up < a.up ? b : a))
  const fromAbove = highest.up - hit.up
  const fromBelow = hit.up - lowest.up
  // Насколько кисти ушли вперёд за удар, в длинах руки
  const push = hit.ext - Math.min(...seg.map((m) => m.ext))
  const atHead = hit.headUp > -0.04

  if (rotation !== null) {
    // Укол: остриё всё время смотрит на противника, рукоять почти не поворачивается,
    // а кисти идут вперёд. Подниматься им можно — укол из Pflug в лицо идёт снизу вверх
    if (Math.abs(rotation) < TURN && push >= 0.2) return 'thrust'
    // Горизонтальный удар: клинок провернулся, а кисти закончили на уровне головы
    if (atHead && fromAbove < 0.2) return 'zwerch'
    // Удар: клинок падает вперёд-вниз (поворот по часовой при взгляде сбоку) или поднимается снизу
    if (fromAbove >= 0.12 && fromAbove >= fromBelow) return 'above'
    if (fromBelow >= 0.12) return 'below'
    return rotation < 0 ? 'above' : 'below'
  }

  // Кисти слились или камера спереди — поворот не виден, судим по пути кистей:
  // укол идёт вперёд и чуть вверх, удар сверху — вниз, удар снизу — сильно вверх
  if (atHead && fromAbove < 0.2) return 'zwerch'
  if (fromAbove < 0.12 && fromBelow < 0.3 && push >= 0.2) return 'thrust'
  if (fromAbove >= 0.12 && fromAbove >= fromBelow) return 'above'
  if (fromBelow >= 0.12) return 'below'
  return push >= 0.2 ? 'thrust' : null
}
