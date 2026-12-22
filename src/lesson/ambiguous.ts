import type { Guard, HemaTerm, Technique } from '@/models/hema'

/**
 * Варианты, которые нельзя давать как неверные: по трактатам или по самому учебнику
 * они тоже годятся, хотя в связях термина не записаны.
 */

/** Разновидности одного действия: верно одно — верны и остальные */
const FAMILIES = [
  ['oberhau', 'zornhau', 'krumphau', 'zwerchhau', 'schielhau', 'scheitelhau'],
  ['stich', 'ansetzen']
]
/** Стойки, где остриё не на линии: укол опасен для любой из них */
const POINT_AWAY = ['vom-tag', 'zornhut', 'alber', 'schrankhut', 'nebenhut', 'wechsel']

/** Против чего приём тоже работает */
const ALSO_AGAINST: Record<string, string[]> = {
  stich: POINT_AWAY,
  // Колют, пока противник готовит удар или замахивается, — любой
  ansetzen: [...POINT_AWAY, 'unterhau', 'mittelhau', 'muehle'],
  zornhau: ['stich'],
  krumphau: ['stich', 'unterhau'],
  zwerchhau: ['zornhut'],
  scheitelhau: ['schrankhut', 'nebenhut', 'wechsel'],
  // Отводят и удары, и уколы
  absetzen: ['mittelhau'],
  nachreisen: ['mittelhau', 'stich'],
  ueberlaufen: ['mittelhau', 'stich'],
  // Срез по рукам, поднятым для удара
  abschneiden: ['oberhau', 'unterhau', 'mittelhau'],
  fehler: ['absetzen'],
  doppelfehler: ['absetzen'],
  // Фиоре: укол ломают и меняют, откуда бы он ни шёл
  'rompere-di-punta': ['punta-falsa'],
  'scambiar-di-punta': ['punta-falsa', 'posta-longa', 'posta-breve', 'posta-di-finestra', 'posta-di-bicorno'],
  'colpo-di-villano': ['sottano', 'mezzano'],
  incrosare: ['sottano', 'mezzano', 'punta', 'colpo-di-villano'],
  // Шаг с линии уводит от любого удара
  'step-offline': ['unterhau', 'mittelhau', 'muehle', 'sottano', 'mezzano', 'punta', 'colpo-di-villano']
}

/**
 * Связи, которые трактат прямо не подтверждает: верным ответом они не бывают.
 */
const UNPROVEN: Record<string, string[]> = {
  // Рингек: финтом обманывают тех, кто любит защищаться, — о стойках там нет
  fehler: ['alber', 'pflug'],
  // Фиоре ломает укол и не говорит, из какой он стойки
  'rompere-di-punta': ['posta-longa', 'posta-breve']
}

/** Верные ответы на «Против чего работает …?» */
export const answersOf = (t: Technique) => t.counters.filter((id) => !UNPROVEN[t.id]?.includes(id))

/**
 * Термины другой традиции. Fendente и Oberhau, Posta di Donna и Vom Tag — почти одно и то же
 * под разными именами, поэтому неверные варианты берутся из той же традиции, что и верный.
 */
export const otherSchool = (a: HemaTerm, b: HemaTerm) => a.tradition.includes('fiore') !== b.tradition.includes('fiore')

/** Против чего работает приём — вместе с тем, что в связях не записано */
export function worksAlso(t: Technique): Set<string> {
  const ids = new Set([t.id, ...t.counters, ...(ALSO_AGAINST[t.id] ?? [])])
  for (const f of FAMILIES) if (f.some((id) => id !== t.id && ids.has(id))) f.forEach((id) => ids.add(id))
  return ids
}

/** Что ломает стойку — вместе с приёмами, которые сами называют её своей целью */
export function breaksAlso(g: Guard, techniques: Technique[]): Set<string> {
  // Vier Versetzen: четыре защиты ломают четыре стойки
  return new Set([...g.brokenBy, 'versetzen', ...techniques.filter((t) => worksAlso(t).has(g.id)).map((t) => t.id)])
}

/** Термины, которые не отличить по переводу («срез» и «срезание») */
const SAME_WORD = [['schnitt', 'abschneiden']]
export const sameWord = (id: string) => new Set(SAME_WORD.filter((x) => x.includes(id)).flat())

/** Термины, которые не отличить на анимации */
const MASTER = ['zornhau', 'krumphau', 'zwerchhau', 'schielhau', 'scheitelhau']
const SAME_LOOK = [
  // Защита Versetzen и есть встречный мастерский удар
  ...MASTER.map((id) => ['versetzen', id]),
  ['stich', 'ansetzen'],
  ['schnitt', 'abschneiden', 'hende-druecken'],
  // Полуповорот — это шаг с переменой ноги, и показан он на ударе сверху
  ['mezza-volta', 'passo'],
  ['mezza-volta', 'fendente']
]
export const sameLook = (id: string) => new Set(SAME_LOOK.filter((x) => x.includes(id)).flat())
