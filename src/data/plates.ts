/**
 * Гравюры и рисунки из трактатов для страниц стоек и приёмов.
 *
 * Файлы лежат в public/plates (миниатюры для списков — в public/plates/s), права описаны
 * в public/plates/LICENSE.txt. Картинки кэшируются навсегда: меняете картинку — меняйте имя файла.
 *
 * Подпись говорит, кто на рисунке делает приём. Фигуру называет сам источник: Мейер указывает
 * лист и сторону в тексте, в краковской рукописи рисунок стоит у своей глоссы, у Фиоре — у своей подписи.
 */
type Book = 'meyer' | 'krakow' | 'getty'

export const PLATE_BOOKS: Record<Book, { title: string; about: string }> = {
  meyer: {
    title: 'Йоахим Мейер, 1570',
    about: 'Раскрашенная гравюра, экземпляр библиотеки Лейпцигского университета. Общественное достояние.'
  },
  krakow: {
    title: 'Краковская рукопись глосс, ок. 1535–1540',
    about: 'MS Germ. Quart. 2020, Ягеллонская библиотека. Общественное достояние.'
  },
  getty: {
    title: "Фиоре де'и Либери, начало XV века",
    about: 'MS Ludwig XV 13, Музей Гетти, программа Open Content.'
  }
}

interface PlateImage {
  book: Book
  /** Лист: «лист B», «л. 11v» */
  folio: string
  /** Файл со всей страницей на Wiktenauer */
  page: string
  w: number
  h: number
}

const meyer = (sheet: string, w: number, h: number): PlateImage => ({
  book: 'meyer',
  folio: sheet === 'Cuts' ? 'схема линий' : `лист ${sheet}`,
  page: `Meyer_1570_Sword_${sheet}.png`,
  w,
  h
})
const krakow = (folio: string, w: number, h: number): PlateImage => ({
  book: 'krakow',
  folio: `л. ${folio}`,
  page: `MS_Germ.Quart.2020_${folio.padStart(4, '0')}.jpg`,
  w,
  h
})
const getty = (folio: string, w: number, h: number): PlateImage => ({
  book: 'getty',
  folio: `л. ${folio}`,
  page: `MS_Ludwig_XV_13_${folio}.jpg`,
  w,
  h
})

/** Имя файла без расширения → откуда он. Размеры нужны, чтобы страница не прыгала при загрузке */
const IMAGES = {
  'meyer-b-ochs': meyer('B', 1000, 957),
  'meyer-b-pflug': meyer('B', 1000, 674),
  'meyer-b-unterhau': meyer('B', 1000, 719),
  'meyer-c-tag': meyer('C', 760, 1000),
  'meyer-c-alber': meyer('C', 1000, 660),
  'meyer-e-zornhut': meyer('E', 1000, 918),
  'meyer-a-langort': meyer('A', 1000, 720),
  'meyer-d-wechsel': meyer('D', 857, 1000),
  'meyer-d-krumphau': meyer('D', 1000, 635),
  'meyer-f-schrankhut': meyer('F', 1000, 746),
  'meyer-g-schielhau': meyer('G', 1000, 625),
  'meyer-h-zwerchhau': meyer('H', 1000, 815),
  'meyer-cuts': meyer('Cuts', 326, 407),
  'krakow-11v': krakow('11v', 1000, 694),
  'krakow-13r': krakow('13r', 1000, 672),
  'krakow-16v': krakow('16v', 1000, 749),
  'krakow-17v': krakow('17v', 1000, 679),
  'krakow-18v': krakow('18v', 1000, 736),
  'krakow-19v': krakow('19v', 1000, 680),
  'krakow-22r': krakow('22r', 1000, 728),
  'krakow-24r': krakow('24r', 1000, 781),
  'krakow-31v': krakow('31v', 1000, 791),
  'krakow-33v': krakow('33v', 1000, 783),
  'krakow-38v': krakow('38v', 1000, 800),
  'krakow-39v': krakow('39v', 1000, 796),
  'krakow-43r': krakow('43r', 1000, 644),
  'krakow-48v': krakow('48v', 1000, 616),
  'krakow-51r': krakow('51r', 1000, 678),
  'krakow-54r': krakow('54r', 1000, 791),
  'getty-23r-fendenti': getty('23r', 1000, 936),
  'getty-23r-sottani': getty('23r', 1000, 925),
  'getty-23r-mezani': getty('23r', 1000, 839),
  'getty-23r-punte': getty('23r', 962, 1000),
  'getty-23v-tutta-porta': getty('23v', 1000, 944),
  'getty-23v-donna': getty('23v', 1000, 828),
  'getty-23v-finestra': getty('23v', 1000, 987),
  'getty-23v-donna-sinistra': getty('23v', 1000, 885),
  'getty-24r-longa': getty('24r', 1000, 677),
  'getty-24r-mezza-porta': getty('24r', 1000, 821),
  'getty-24r-breve': getty('24r', 1000, 820),
  'getty-24r-dente': getty('24r', 1000, 928),
  'getty-24v-coda-longa': getty('24v', 1000, 849),
  'getty-24v-bicorno': getty('24v', 1000, 850),
  'getty-24v-frontale': getty('24v', 896, 1000),
  'getty-25v-incrosare': getty('25v', 1000, 762),
  'getty-26r-villano': getty('26r', 1000, 783),
  'getty-26v-scambiar': getty('26v', 1000, 641),
  'getty-26v-rompere': getty('26v', 1000, 703),
  'getty-27v-punta-falsa': getty('27v', 1000, 689),
  'getty-28r-pomo': getty('28r', 1000, 737)
} satisfies Record<string, PlateImage>

export interface Plate extends PlateImage {
  file: string
  /** Кто здесь что делает */
  caption: string
  /** Расхождение с текстом или с нашей анимацией */
  note?: string
}

const plate = (file: keyof typeof IMAGES, caption: string, note?: string): Plate => ({ file, ...IMAGES[file], caption, note })

/** По id термина; первая картинка попадает и на карточку в списке */
export const PLATES: Record<string, Plate[]> = {
  // Стойки
  'vom-tag': [plate('meyer-c-tag', 'Фигура на переднем плане: меч высоко над головой, впереди левая нога.')],
  ochs: [plate('meyer-b-ochs', 'Фигура на переднем плане: рукоять у головы, остриё смотрит в лицо противнику.')],
  pflug: [
    plate('krakow-39v', 'Рисунок к глоссе о Pflug: рукоять у правого бедра, остриё направлено в лицо, впереди левая нога.'),
    plate('meyer-b-pflug', 'Фигура на переднем плане: у Мейера впереди правая нога, а рукоять — у переднего колена.')
  ],
  alber: [plate('meyer-c-alber', 'Фигура справа: руки вытянуты, остриё на земле перед собой.', 'У Мейера впереди левая нога, на анимации — правая, как в глоссах.')],
  langort: [plate('meyer-a-langort', 'Фигура справа: руки вытянуты, остриё направлено в лицо противнику.')],
  zornhut: [plate('meyer-e-zornhut', 'Фигура на переднем плане: меч заведён за плечо, клинок висит за спиной.')],
  schrankhut: [
    plate('meyer-f-schrankhut', 'Фигура на переднем плане: руки скрещены, остриё стоит на земле.'),
    plate('krakow-19v', 'Оба бойца стоят в Schrankhut. Рисунок сделан к глоссе о том, как бить из неё Krumphau.')
  ],
  wechsel: [plate('meyer-d-wechsel', 'Фигура на переднем плане: меч опущен остриём к земле сбоку, впереди правая нога.')],

  // Стойки Фиоре: красная подпись над фигурой делит их на ударные, устойчивые и неустойчивые
  'tutta-porta-di-ferro': [plate('getty-23v-tutta-porta', 'Меч опущен остриём к земле. Подпись: «Porta di ferro, pulsativa» — «ударная».')],
  'posta-di-donna': [plate('getty-23v-donna', 'Меч лежит на плече, клинок висит за спиной. Подпись: «Posta de donna destraza, pulsativa» — «ударная».')],
  'posta-di-finestra': [plate('getty-23v-finestra', 'Рукоять у головы, остриё смотрит вперёд. Подпись: «Posta de fenestra, instabile» — «неустойчивая».')],
  'posta-di-donna-sinistra': [plate('getty-23v-donna-sinistra', 'Меч на левом плече, клинок лежит за шеей, остриё смотрит на противника. Подпись: «Posta di donna la sinestra, pulsativa» — «ударная».', 'На анимации клинок уходит назад, как в зеркале правой стойки.')],
  'posta-longa': [plate('getty-24r-longa', 'Руки вытянуты, остриё впереди. Подпись: «Posta longa, instabile» — «неустойчивая».')],
  'mezza-porta-di-ferro': [plate('getty-24r-mezza-porta', 'Меч опущен перед собой, остриё у земли. Подпись: «Porta di ferro mezana, stabile» — «устойчивая».')],
  'posta-breve': [plate('getty-24r-breve', 'Рукоять у корпуса, остриё вперёд. Подпись: «Posta breve, stabile» — «устойчивая».')],
  'dente-di-zenghiaro': [plate('getty-24r-dente', 'Меч опущен остриём вниз. Подпись: «Dente di cenghiaro, stabile» — «устойчивая».')],
  'coda-longa': [plate('getty-24v-coda-longa', 'Меч отведён назад, остриё у земли. Подпись: «Posta di choda longa, stabile» — «устойчивая».')],
  'posta-di-bicorno': [plate('getty-24v-bicorno', 'Кисти у подбородка, локти согнуты, остриё поднято к противнику. Подпись: «Posta di Bichorno, instabile» — «неустойчивая».')],
  'posta-frontale': [plate('getty-24v-frontale', 'Кисти перед лицом, клинок поднят. Подпись: «Posta frontale ditta corona, instabile» — «неустойчивая», «названная короной».')],

  // Удары
  oberhau: [plate('meyer-cuts', 'Линии ударов у Мейера: Oberhau идёт прямо сверху вниз, от A к E.')],
  mittelhau: [plate('meyer-cuts', 'Линии ударов у Мейера: Mittelhau идёт поперёк, по линии G–C.')],
  unterhau: [
    plate(
      'meyer-b-unterhau',
      'Боец справа закончил удар: гарда высоко над головой.',
      'На листе эта пара стоит справа, а в тексте Мейера названа левой. Переводчик на Wiktenauer считает это опиской: описанию подходит правая.'
    )
  ],
  zornhau: [plate('krakow-11v', 'Боец слева связал чужой меч и сразу колет — это Zornort.')],
  krumphau: [
    plate('krakow-18v', 'Боец слева бьёт со скрещёнными руками по кистям противника, который стоит в Ochs.'),
    plate('meyer-d-krumphau', 'Пара на заднем плане: у правого бойца руки скрещены, клинок падает на руки противника.')
  ],
  zwerchhau: [
    plate('krakow-22r', 'Боец справа: гарда над головой, клинок идёт поперёк в голову.'),
    plate('meyer-h-zwerchhau', 'Пара на заднем плане: правый боец закрыт гардой и тем же движением попадает в голову.')
  ],
  schielhau: [
    plate('krakow-33v', 'Боец слева бьёт коротким лезвием поверх чужого клинка.'),
    plate('meyer-g-schielhau', 'Пара на переднем плане: левый боец вывернул кисти и бьёт коротким лезвием в голову.')
  ],
  scheitelhau: [plate('krakow-38v', 'Противник закрылся. Боец слева держит рукоять высоко и опускает остриё ему в грудь.')],
  fendente: [plate('getty-23r-fendenti', 'Мечи на фигуре показывают пути fendenti: сверху вниз, от головы до колена.')],
  sottano: [plate('getty-23r-sottani', 'Мечи на фигуре показывают пути sottani: снизу вверх, от колена до середины лба.')],
  mezzano: [plate('getty-23r-mezani', 'Мечи лежат поперёк: так идут mezani, справа длинным лезвием, слева коротким.')],

  // Уколы и срезы
  punta: [plate('getty-23r-punte', 'Меч на фигуре показывает путь уколов: по середине тела, от паха до лба.')],
  schnitt: [plate('krakow-24r', 'Верхний срез: противник ушёл из связки, и боец слева кладёт длинное лезвие ему на руки.')],

  // Защиты
  absetzen: [plate('krakow-48v', 'Начало приёма: боец слева ждёт в Pflug, боец справа готовит укол.')],
  nachreisen: [plate('krakow-43r', 'Боец слева промахнулся, его меч ушёл вниз. Боец справа бьёт вдогонку в голову.')],
  'colpo-di-villano': [plate('getty-26r-villano', 'Ученик с подвязкой, слева, принял удар на середину клинка, и чужой меч соскальзывает к земле.')],
  'scambiar-di-punta': [plate('getty-26v-scambiar', 'Ученик с подвязкой, справа: руки низко, остриё в лицо, чужой укол проходит мимо.')],
  'rompere-di-punta': [plate('getty-26v-rompere', 'Ученик с подвязкой, справа, сбил укол и прижал чужой меч к земле.')],

  // Связка
  winden: [plate('krakow-13r', 'Боец слева поднял рукоять перед головой и поверх чужого клинка колет в лицо.')],
  durchwechseln: [plate('krakow-51r', 'Боец справа провёл остриё под чужим мечом и колет с другой стороны.')],
  duplieren: [plate('krakow-16v', 'Боец слева поднял руки и бьёт в голову за клинком противника.')],
  mutieren: [plate('krakow-17v', 'Боец слева перевалил меч через чужой клинок и колет вниз.')],
  incrosare: [plate('getty-25v-incrosare', 'Мастер в короне и его противник скрестили мечи серединой. Это ещё широкая игра.')],

  // Финты
  doppelfehler: [plate('krakow-31v', 'Конец приёма: боец слева режет в лицо за клинком противника.')],
  'punta-falsa': [plate('getty-27v-punta-falsa', 'Ученик с подвязкой, справа, взял свой клинок левой рукой и колет в горло.')],

  // Борьба
  durchlaufen: [plate('krakow-54r', 'Боец слева держит меч за навершие над головой, правой рукой обхватил противника и бросает.')],
  'colpo-di-pomo': [plate('getty-28r-pomo', 'Ученик с подвязкой, слева, перехватил чужие руки и бьёт навершием в лицо.')]
}

export const plateUrl = (p: Plate, small = false) => `${import.meta.env.BASE_URL}plates/${small ? 's/' : ''}${p.file}.webp`
export const platePage = (p: Plate) => `https://wiktenauer.com/wiki/File:${p.page}`
