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
/** Глоссы из Cod. 44 A 8. Страница самого Петера фон Данцига — другая: там только бой в доспехах */
const DANZIG_PAGE = 'https://wiktenauer.com/wiki/Pseudo-Peter_von_Danzig'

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
  counteractions: {
    anchor: '5_-_A_useful_reminder_about_counteractions',
    title: 'Гл. 5 — A useful reminder about counteractions'
  },
  indes: {
    anchor: '8_-_About_Before,_After,_Simultaneous,_and_Indes',
    title: 'Гл. 8 — About Before, After, Simultaneous, and Indes'
  },
  openings: {
    anchor: '10_-_How_one_should_fence_at_the_four_openings',
    title: 'Гл. 10 — How one should fence at the four openings'
  },
  fromStances: { anchor: '11_-_Fencing_from_the_Stances', title: 'Гл. 11 — Fencing from the Stances' },
  verses: { anchor: 'Part_Three', title: 'Часть 3 — толкование стихов' }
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
  treatise: 'Псевдо-Петер фон Данциг (Cod. 44 A 8)',
  url: DANZIG_PAGE
}

/** Фиоре: перевод Getty на Wiktenauer. Якорей у разделов нет — текстовые фрагменты, сверены со страницей */
const FIORE_PAGE = 'https://wiktenauer.com/wiki/Fiore_de%27i_Liberi/Sword_in_Two_Hands'
const FIORE_NARROW_PAGE = 'https://wiktenauer.com/wiki/Fiore_de%27i_Liberi/Sword_in_Two_Hands/Narrow_Play'
const FIORE_WIDE_PAGE = 'https://wiktenauer.com/wiki/Fiore_de%27i_Liberi/Sword_in_Two_Hands/Wide_Play'
const FIORE = "Fiore de'i Liberi, Fior di Battaglia — меч в двух руках"

export const fiore = (text: string, folio: string): SourceRef => ({
  treatise: FIORE,
  folio,
  url: `${FIORE_PAGE}#:~:text=${fragment(text)}`
})
export const fioreWide = (text: string, folio: string): SourceRef => ({
  treatise: `${FIORE} — широкая игра`,
  folio,
  url: `${FIORE_WIDE_PAGE}#:~:text=${fragment(text)}`
})
export const fioreNarrow = (text: string, folio: string): SourceRef => ({
  treatise: `${FIORE} — тесная игра`,
  folio,
  url: `${FIORE_NARROW_PAGE}#:~:text=${fragment(text)}`
})

/** Рингек в переводе Trosclair 2015 — там главы о финтах и о «до и после» названы отдельно */
const RINGECK_2015_PAGE = 'https://wiktenauer.com/wiki/Sigmund_ain_Ringeck/Christian_Trosclair'
export const ringeck2015 = (text: string, folio: string): SourceRef => ({
  treatise: 'Sigmund ain Ringeck — перевод Trosclair, 2015',
  folio,
  url: `${RINGECK_2015_PAGE}#:~:text=${fragment(text)}`
})

const FOUR_POSITIONS = ringeck('These are the four positions', 68)
/** Schrankhut у Рингека названа в глоссе о Krumphau: туда падает удар, и из неё бьют */
const BARRIER_GUARD = ringeck('Crook. Whoever fully commits', 43)
const LONG_POINT = ringeck('Hereafter note what is called here, the long point')
/** Подметающие удары из Nebenhut — отдельный текст той же рукописи, что и Рингек */
const STREICHEN: SourceRef = {
  treatise: 'Stuck im aufstreichen (MS Dresd. C 487; также Paurenfeyndt, 1516)',
  folio: 'л. 49r–54r: удары снизу из Nebenhut и Schrankhut',
  url: 'https://wiktenauer.com/wiki/Stuck_im_aufstreichen'
}

/**
 * Дополнительные источники, найденные при сверке стоек и приёмов (декабрь 2026).
 * Черновой перевод Мейера (Garber, Chidester) — PDF на Wiktenauer: там прямо сказано,
 * что всё, что делают из Ochs, можно делать и из Zornhut.
 */
const MEYER_GARBER: SourceRef = {
  treatise: 'Joachim Meyer, 1570 — черновой перевод Garber и Chidester (PDF)',
  folio: 'Гл. 3, Zornhut: всё из Ochs можно фехтовать и отсюда; гл. 11: пьесы из Ochs',
  url: 'https://www.wiktenauer.com/images/7/76/Meyer_1570_sword_draft_translation_(Garber-Chidester).pdf'
}
/** Глосса о четырёх защитах: Zwerch ломает Vom Tag */
const GLOSS_FOUR_PARRIES = ringeck('The second is the crosswise cut which breaks the guard', 71)
/** Рингек в переводе ARMA: Zwerch из связки и по четырём зонам */
const RINGECK_ARMA: SourceRef = {
  treatise: 'Sigmund Ringeck — перевод на сайте ARMA',
  folio: 'Zwerch из связки и по четырём зонам',
  url: 'https://thearma.org/Manuals/Ringeck.htm'
}
/** Современные разборы — не трактаты, а интерпретации */
const ARMA_MASTERCUTS: SourceRef = {
  treatise: 'Walczak, Norwood — «The Five Master Cuts» (ARMA), разбор',
  folio: 'Zwerchhau: справа короткое лезвие, слева длинное; Krumphau — исходные стойки',
  url: 'https://thearma.org/essays/mastercuts.html'
}
const HEMA101_OCHS: SourceRef = {
  treatise: "HEMA101 — Meyer's longsword 101, гл. 11 (разбор)",
  folio: 'Пьесы из Ochs: Zornhau и Zwerch',
  url: 'https://www.hema101.com/post/meyer-s-longsword-101-chapter-11-fencing-from-the-stances-ochs-ox-einhorn-unicorn-and-schl'
}
const HEMA101_TAG: SourceRef = {
  treatise: "HEMA101 — Meyer's longsword 101, гл. 11 (разбор)",
  folio: 'Пьесы из Vom Tag: Zwerch справа и слева',
  url: 'https://www.hema101.com/post/meyer-s-longsword-101-chapter-11-fencing-from-the-stances-high-guard-oberhut-tag'
}

/** Источники по id термина: первым идёт самое точное место */
export const SOURCES: Record<string, SourceRef[]> = {
  // Стойки
  'vom-tag': [FOUR_POSITIONS, meyer('stances'), GLOSS_FOUR_PARRIES, danzig, HEMA101_TAG],
  ochs: [FOUR_POSITIONS, meyer('stances'), meyer('fromStances'), MEYER_GARBER, danzig, HEMA101_OCHS],
  pflug: [FOUR_POSITIONS, meyer('stances'), danzig],
  alber: [FOUR_POSITIONS, meyer('stances'), danzig],
  langort: [LONG_POINT, meyer('stances'), meyer('fromStances'), danzig, ringeck('Squint to the point', 61)],
  zornhut: [meyer('stances'), MEYER_GARBER],
  schrankhut: [danzig, BARRIER_GUARD, meyer('stances'), meyer('fromStances'), STREICHEN],
  nebenhut: [meyer('stances'), meyer('fromStances'), STREICHEN],
  wechsel: [meyer('stances')],

  // Удары
  oberhau: [meyer('cuts'), ringeck('Learn five cuts', 21)],
  mittelhau: [meyer('cuts')],
  unterhau: [meyer('cuts'), ringeck('About overrunning', 80)],
  zornhau: [ringeck('This is the wrath-cut with its plays', 27), meyer('cuts'), meyer('fromStances'), danzig, HEMA101_OCHS],
  krumphau: [ringeck('The crooked cut with its plays', 42), BARRIER_GUARD, meyer('cuts'), meyer('fromStances'), danzig, ARMA_MASTERCUTS],
  zwerchhau: [
    ringeck('The crosswise cut with its plays', 49),
    GLOSS_FOUR_PARRIES,
    RINGECK_ARMA,
    meyer('cuts'),
    meyer('fromStances'),
    MEYER_GARBER,
    danzig,
    ARMA_MASTERCUTS,
    HEMA101_OCHS,
    HEMA101_TAG
  ],
  schielhau: [ringeck('The cockeyed cut with its plays', 58), meyer('cuts'), danzig],
  scheitelhau: [ringeck('This is the part cut with its plays', 63), meyer('cuts'), danzig],

  muehle: [meyer1561, meyer('cuts')],

  // Уколы
  stich: [ringeck('About the four openings', 36), meyer('stances')],
  ansetzen: [ringeck('Lodge against four regions', 74), danzig],

  // Срезы
  schnitt: [ringeck('Four are the slices', 94), meyer('counteractions')],
  abschneiden: [ringeck('About cutting off', 93), danzig, meyer('counteractions')],
  'hende-druecken': [ringeck('About the transformation of the slice', 95), danzig, meyer('counteractions')],

  // Защиты
  versetzen: [ringeck('This is the text and the gloss of the four parries', 70), danzig],
  absetzen: [ringeck('How one shall displace cuts and thrusts', 83), danzig, meyer('counteractions')],
  nachreisen: [ringeck('About pursuing', 75), meyer('counteractions'), danzig],
  ueberlaufen: [ringeck('About overrunning', 80), danzig],

  // Связка
  winden: [ringeck('How one shall properly find cuts and thrusts in all windings', 33), danzig],
  haengen: [ringeck('About the two hangings', 96), danzig, meyer('counteractions')],
  durchwechseln: [ringeck('About Disengaging', 86), meyer('counteractions'), danzig],
  zucken: [ringeck('About the yanking back', 88), danzig, meyer('counteractions')],
  abnehmen: [ringeck('Then take off above without concern', 28)],
  duplieren: [ringeck('The doubling', 39), danzig, meyer('counteractions')],
  mutieren: [ringeck('Note the mutating', 39), danzig],
  sprechfenster: [ringeck('About the speaking window', 98), danzig],

  // Фиоре: стойки
  'posta-di-donna': [fiore('Guard or Post of the Lady', 'Posta di Donna')],
  'posta-di-donna-sinistra': [fiore('Guard of the Lady on the left', 'Posta di Donna la Sinestra')],
  'posta-di-finestra': [fiore('Window Guard', 'Posta di Finestra')],
  'posta-longa': [fiore('is the Long Guard', 'Posta Longa')],
  'tutta-porta-di-ferro': [fiore('Iron Gate, which is a very strong guard', 'Tutta Porta di Ferro')],
  'mezza-porta-di-ferro': [fiore('Half Iron Door', 'Mezza Porta di Ferro')],
  'dente-di-zenghiaro': [fiore('wild boar', 'Dente di Zenghiaro')],
  'posta-breve': [fiore('is the Short Guard', 'Posta Breve')],
  'coda-longa': [fiore('Long Tail Guard', 'Posta di Coda Longa')],
  'posta-di-bicorno': [fiore('Two Horned Guard', 'Posta di Bicorno')],
  'posta-frontale': [fiore('Forehead Guard', 'Posta Frontale (Corona)')],

  // Фиоре: удары и игры
  fendente: [fiore('We are the downward blows', 'Fendenti')],
  sottano: [fiore('We are the rising blows', 'Sottani')],
  mezzano: [fiore('We are the middle blows', 'Mezani')],
  punta: [fiore('deadly thrusts', 'Punte')],
  'scambiar-di-punta': [fioreWide('when your opponent thrusts at you', 'Scambiar de punta, Getty 26v-a')],
  'rompere-di-punta': [fioreWide('you proceed with your hands high', 'Rompere de punta, Getty 26v-c')],
  'colpo-di-villano': [fioreWide('wait for the Peasant to attack first', 'Colpo di villano, Getty 26r-a')],
  incrosare: [fioreWide('this time at the middle of the swords', 'Скрещение серединой, Getty 25v-a'), fioreNarrow('crossed swords', 'Тесная игра: первый мастер')],
  'colpo-di-pomo': [fioreNarrow('pommel strike', 'Тесная игра: удары навершием')],

  // Финты
  fehler: [ringeck2015('is called the failer', '«…and is called the failer»'), danzig, meyer('verses')],
  doppelfehler: [ringeck2015('the double failer', '«This is the text and the gloss of a failer»'), danzig, meyer('verses')],
  'punta-falsa': [fioreWide('making a powerful attack against my opponent', 'Punta falsa — Getty 27v')],

  // Борьба
  durchlaufen: [ringeck('About Slipping through', 91), danzig]
}

/** Подставляет точные источники в термин, если они есть */
export const withSources = <T extends { id: string; sources: SourceRef[] }>(item: T): T => ({
  ...item,
  sources: SOURCES[item.id] ?? item.sources
})
