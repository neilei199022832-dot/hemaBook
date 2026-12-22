import type { SourceRef, Technique } from '@/models/hema'
import { fiore, fioreWide } from './sources'

/** Getty 22r: четыре вида движения и три поворота */
const FOLIO = 'Getty 22r — шаги и повороты'
const fourMoves = fiore('four types of movement', FOLIO)
const shuffle = fiore('a shuffle step in any direction', `${FOLIO} (примечание переводчика)`)
const turnInPlace = fiore('A turn in place is when without actually stepping', FOLIO)
const halfTurn = fiore('A half turn is when you make a step forwards or backwards', FOLIO)
const fullTurn = fiore('A full turn is when you circle one foot', FOLIO)
const traversa: SourceRef = {
  treatise: 'Marozzo.com — «Traversare, traversando, attraverso» (разбор слов Фиоре)',
  folio: 'современный разбор: автор сомневается, что «a la traversa» — направление шага',
  url: 'https://www.marozzo.com/articles/traversare-traversando-attraverso'
}
const tilvis: SourceRef = {
  treatise: 'Ville Tilvis, «The perfect guard position… suggested by the geometry of Volta Stabile», 2015',
  folio: 'современный разбор',
  url: 'https://www.guywindsor.net/wp-content/uploads/2015/04/volta-stabile.pdf'
}

/**
 * Работа ног. В немецких трактатах шаги описаны внутри пьес («с шагом правой ногой»),
 * у Фиоре есть отдельные названия шагов и поворотов.
 */
export const footworkTechniques: Technique[] = [
  {
    id: 'passo',
    kind: 'footwork',
    name: { original: 'Passare', ru: 'Шаг с переменой ноги', aliases: ['Schritt', 'Tornare (назад)'] },
    tradition: ['fiore'],
    summary: 'Задняя нога проходит вперёд и становится передней. Главный шаг для удара.',
    description: [
      'Задняя нога проходит мимо передней и становится впереди — как обычный шаг при ходьбе. Назад так же: передняя нога уходит назад (у Фиоре — tornare).',
      'Большинство ударов немецкой школы делаются именно с этим шагом: удар справа — с шагом правой ногой. Шаг даёт удару дистанцию и вес, а смена ноги разворачивает таз.'
    ],
    keyPoints: ['Удар и шаг заканчиваются одновременно', 'Таз не поднимается и не проваливается — идёт ровно'],
    mistakes: ['Сначала шаг, потом удар: противник видит атаку заранее'],
    fromGuards: ['vom-tag', 'posta-di-donna'],
    counters: [],
    related: ['accrescere', 'step-offline', 'mezza-volta', 'oberhau', 'zornhau'],
    sources: [fourMoves, halfTurn]
  },
  {
    id: 'accrescere',
    kind: 'footwork',
    name: { original: 'Accrescere / Discrescere', ru: 'Приставной шаг вперёд и назад' },
    tradition: ['fiore'],
    summary: 'Передняя нога шагает вперёд, задняя подтягивается. Стойка не меняется.',
    description: [
      'Вперёд — сначала передняя нога, потом задняя; назад — сначала задняя, потом передняя. Ноги не меняются местами, поэтому стойка и сторона остаются прежними.',
      'Это шаг для подстройки дистанции: подойти на полшага для укола или отойти от удара, не меняя стойки. У Фиоре эти движения называются accrescere и discrescere.'
    ],
    keyPoints: ['Шаг короткий, ноги не сводятся вместе', 'Корпус не наклоняется вслед за ногой'],
    mistakes: ['Ставить ноги рядом: стойка теряет устойчивость'],
    fromGuards: ['langort', 'posta-longa', 'posta-breve', 'pflug'],
    counters: [],
    related: ['passo', 'stich', 'punta'],
    sources: [shuffle, fourMoves]
  },
  {
    id: 'step-offline',
    kind: 'footwork',
    name: { original: 'Passare a la traversa', ru: 'Шаг с линии атаки', aliases: ['Шаг в сторону', 'треугольный шаг'] },
    tradition: ['fiore'],
    summary: 'Шаг вперёд и в сторону: вы уходите с линии удара, а противник остаётся на линии вашего.',
    description: [
      'Шаг идёт не прямо на противника, а вперёд под углом. Его удар проходит мимо, а ваш клинок — по-прежнему на нём.',
      'Так выполняются Krumphau и Zwerchhau со шагом в сторону, защита от удара крестьянина у Фиоре, обмен уколами. У Фиоре это шаг «поперёк» (a la traversa), современные школы называют его треугольным шагом.'
    ],
    keyPoints: ['Угол 30–45°, а не шаг вбок', 'Корпус и остриё остаются направлены на противника'],
    mistakes: ['Шаг строго вбок: дистанция не сокращается, и удар не достаёт'],
    fromGuards: ['vom-tag', 'tutta-porta-di-ferro', 'mezza-porta-di-ferro'],
    counters: ['oberhau', 'fendente', 'stich'],
    related: ['krumphau', 'zwerchhau', 'colpo-di-villano', 'scambiar-di-punta'],
    sources: [fioreWide('advance your front foot off the line', 'Шаг с линии в обмене уколами, Getty 26v-a'), traversa]
  },
  {
    id: 'volta-stabile',
    kind: 'footwork',
    name: { original: 'Volta stabile', ru: 'Неподвижный поворот' },
    tradition: ['fiore'],
    summary: 'Поворот на подушечках стоп без шага: меч и корпус переходят на другую сторону.',
    description: [
      'Стопы остаются на месте, вес уходит на заднюю ногу, а корпус поворачивается на подушечках стоп. Меч переходит с одной стороны на другую, например из Posta di Donna справа в Posta di Donna слева.',
      'По Фиоре, этот поворот позволяет играть вперёд и назад на одной стороне, не сдвигая ног. Современные исследователи разбирают его геометрию: при повороте задняя нога становится передней на новой линии.'
    ],
    keyPoints: ['Ноги не отрываются от пола', 'Вес на мгновение уходит назад'],
    fromGuards: ['posta-di-donna', 'posta-di-donna-sinistra'],
    toGuards: ['posta-di-donna-sinistra', 'posta-di-donna'],
    counters: [],
    related: ['mezza-volta', 'tutta-volta'],
    sources: [turnInPlace, tilvis]
  },
  {
    id: 'mezza-volta',
    kind: 'footwork',
    name: { original: 'Mezza volta', ru: 'Полуповорот' },
    tradition: ['fiore'],
    summary: 'Шаг с переменой ноги — вперёд или назад. С ним идут почти все удары Фиоре.',
    description: [
      'Полуповорот — это шаг, при котором задняя нога проходит вперёд (или передняя уходит назад). Корпус поворачивается на пол-оборота вместе с ним.',
      'Фенденте из Posta di Donna с полуповоротом приходит в Dente di Zenghiaro уже с другой ногой впереди — и сразу готов к следующему удару.'
    ],
    fromGuards: ['posta-di-donna', 'tutta-porta-di-ferro'],
    counters: [],
    related: ['passo', 'fendente', 'volta-stabile'],
    sources: [halfTurn]
  },
  {
    id: 'tutta-volta',
    kind: 'footwork',
    name: { original: 'Tutta volta', ru: 'Полный поворот' },
    tradition: ['fiore'],
    summary: 'Одна нога описывает круг вокруг другой: полный поворот и выход на новую линию.',
    description: [
      'Одна нога остаётся на месте, другая описывает круг вокруг неё. Боец поворачивается и оказывается на новой линии.',
      'Применяется, когда нужно резко сменить направление: уйти от натиска, зайти сбоку или повернуться к другому противнику.'
    ],
    keyPoints: ['Опорная нога на подушечке', 'Голова и меч поворачиваются первыми'],
    fromGuards: ['posta-di-donna'],
    counters: [],
    related: ['volta-stabile', 'mezza-volta', 'step-offline'],
    sources: [fullTurn]
  }
]
