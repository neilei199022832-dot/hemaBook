import type { SourceRef } from '@/models/hema'

/**
 * Ссылки на конкретные места трактатов.
 *
 * Рингек — перевод Кристиана Трокслера (2022) на Wiktenauer. Якорей у глав там нет,
 * поэтому используется текстовый фрагмент (#:~:text=…): браузер прокручивает страницу
 * к заголовку главы и подсвечивает его. Заголовки сверены со страницей.
 *
 * Мейер — страница Joachim Meyer на Wiktenauer, у глав трактата 1570 года есть якоря.
 */

const RINGECK_PAGE = 'https://wiktenauer.com/wiki/Sigmund_ain_Ringeck/Christian_Trosclair_2022'
const MEYER_PAGE = 'https://wiktenauer.com/wiki/Joachim_Meyer'
const DANZIG_PAGE = 'https://wiktenauer.com/wiki/Peter_von_Danzig_zum_Ingolstadt'

/** Кодирование для текстового фрагмента: дефис, запятая и амперсанд — служебные символы */
const fragment = (text: string) =>
  encodeURIComponent(text).replace(/-/g, '%2D').replace(/,/g, '%2C').replace(/&/g, '%26')

export const ringeck = (heading: string, verse?: number): SourceRef => ({
  treatise: 'Sigmund ain Ringeck — перевод Trosclair, 2022',
  folio: verse ? `«${heading}», стих ${verse}` : `«${heading}»`,
  url: `${RINGECK_PAGE}#:~:text=${fragment(heading)}`
})

const MEYER_SECTIONS = {
  stances: { anchor: '3_-_About_the_stances_or_guards', title: 'Гл. 3 — About the stances or guards' },
  cuts: { anchor: '4_-_About_the_cuts', title: 'Гл. 4 — About the cuts' },
  indes: {
    anchor: '8_-_About_Before,_After,_Simultaneous,_and_Indes',
    title: 'Гл. 8 — About Before, After, Simultaneous, and Indes'
  },
  openings: {
    anchor: '10_-_How_one_should_fence_at_the_four_openings',
    title: 'Гл. 10 — How one should fence at the four openings'
  },
  fromStances: { anchor: '11_-_Fencing_from_the_Stances', title: 'Гл. 11 — Fencing from the Stances' }
} as const

export const meyer = (section: keyof typeof MEYER_SECTIONS): SourceRef => ({
  treatise: 'Joachim Meyer, Gründtliche Beschreibung, 1570 — меч',
  folio: MEYER_SECTIONS[section].title,
  url: `${MEYER_PAGE}#${MEYER_SECTIONS[section].anchor}`
})

/** Ранняя рукопись Мейера (1561): удары с проводом клинка вокруг головы и «кружение» */
const meyer1561: SourceRef = {
  treatise: 'Joachim Meyer, рукопись 1561 (Veldenz) — меч',
  folio: 'Part One: Winding Cut, Circling',
  url: `${MEYER_PAGE}#Part_One`
}

const danzig: SourceRef = {
  treatise: 'Peter von Danzig (Cod. 44 A 8)',
  url: DANZIG_PAGE
}

const FOUR_POSITIONS = ringeck('These are the four positions', 68)

/** Источники по id термина: первым идёт самое точное место */
export const SOURCES: Record<string, SourceRef[]> = {
  // Стойки
  'vom-tag': [FOUR_POSITIONS, meyer('stances'), danzig],
  ochs: [FOUR_POSITIONS, meyer('stances'), danzig],
  pflug: [FOUR_POSITIONS, meyer('stances'), danzig],
  alber: [FOUR_POSITIONS, meyer('stances'), danzig],
  langort: [meyer('stances'), ringeck('The cockeyed cut with its plays', 58)],
  zornhut: [meyer('stances')],
  schrankhut: [meyer('stances')],
  nebenhut: [meyer('stances'), danzig],
  wechsel: [meyer('stances')],

  // Удары
  oberhau: [meyer('cuts'), ringeck('Learn five cuts', 21)],
  mittelhau: [meyer('cuts')],
  unterhau: [meyer('cuts'), ringeck('About overrunning', 80)],
  zornhau: [ringeck('This is the wrath-cut with its plays', 27), meyer('cuts'), danzig],
  krumphau: [ringeck('The crooked cut with its plays', 42), meyer('cuts'), danzig],
  zwerchhau: [ringeck('The crosswise cut with its plays', 49), meyer('cuts'), danzig],
  schielhau: [ringeck('The cockeyed cut with its plays', 58), meyer('cuts'), danzig],
  scheitelhau: [ringeck('This is the part cut with its plays', 63), meyer('cuts'), danzig],

  muehle: [meyer1561, meyer('cuts')],

  // Уколы
  stich: [ringeck('About the four openings', 36), meyer('openings')],
  ansetzen: [ringeck('About the four openings', 36), danzig],

  // Срезы
  schnitt: [ringeck('Four are the slices', 94), meyer('cuts')],
  abschneiden: [ringeck('About cutting off', 93), danzig],
  'hende-druecken': [ringeck('Turn your edges To flatten', 95)],

  // Защиты
  versetzen: [ringeck('This is the text and the gloss of the four parries', 70), danzig],
  absetzen: [ringeck('How one shall displace cuts and thrusts', 83), danzig],
  nachreisen: [ringeck('About pursuing', 75), meyer('indes'), danzig],
  ueberlaufen: [ringeck('About overrunning', 80), danzig],

  // Связка
  winden: [ringeck('How one shall properly find cuts and thrusts in all windings', 33), danzig],
  haengen: [ringeck('About the two hangings', 96), danzig],
  durchwechseln: [ringeck('About Disengaging', 86), meyer('cuts'), danzig],
  zucken: [ringeck('About the yanking back', 88), danzig],
  abnehmen: [ringeck('Be strong in turn', 29)],
  duplieren: [ringeck('The doubling', 39), danzig],
  mutieren: [ringeck('Note the mutating', 39), danzig],
  sprechfenster: [ringeck('About the speaking window', 98), danzig],

  // Борьба
  durchlaufen: [ringeck('About Slipping through', 91), danzig]
}

/** Подставляет точные источники в термин, если они есть */
export const withSources = <T extends { id: string; sources: SourceRef[] }>(item: T): T => ({
  ...item,
  sources: SOURCES[item.id] ?? item.sources
})
