import type { SourceRef } from '@/models/hema'
import { fioreNarrow } from './sources'

/** Фаза боя в одной из школ */
export interface Phase {
  name: string
  original: string
  text: string
}

export interface SchoolPhases {
  id: 'lichtenauer' | 'meyer' | 'fiore'
  school: string
  phases: Phase[]
  note?: string
}

export const PHASES: SchoolPhases[] = [
  {
    id: 'lichtenauer',
    school: 'Лихтенауэр (Рингек, Данциг)',
    phases: [
      { original: 'Zufechten', name: 'Подход', text: 'Бой на расстоянии до первого касания клинков: стойки, их смена, первый удар.' },
      { original: 'Krieg', name: '«Война»', text: 'Всё, что происходит после встречи клинков: связка, чувство, навивание, Duplieren и Mutieren.' },
      { original: 'Ringen am Schwert', name: 'Борьба у меча', text: 'Дистанция, на которой можно схватить противника, его руки или меч.' }
    ],
    note: 'Немецкая школа делит бой прежде всего по дистанции: до контакта клинков, контакт и захваты.'
  },
  {
    id: 'meyer',
    school: 'Мейер (1570)',
    phases: [
      { original: 'Zufechten', name: 'Начало', text: 'Подход и первый удар. Мейер советует использовать его, чтобы создать удобный момент для атаки.' },
      { original: 'Handarbeit', name: 'Середина', text: '«Работа рук»: навивание, срезы, смена сторон и зон в связке.' },
      { original: 'Abzug', name: 'Конец', text: 'Безопасный отход: выйти из боя так, чтобы противник не ударил вслед.' }
    ],
    note: 'Мейер прямо делит любой поединок на начало, середину и конец и добавляет отдельную главу об отходе.'
  },
  {
    id: 'fiore',
    school: 'Фиоре (Getty, ок. 1400)',
    phases: [
      {
        original: 'Zogho largo',
        name: 'Широкая игра',
        text: 'Скрещение клинков у острия или у середины, когда можно свободно бить — обычно с шагом.'
      },
      {
        original: 'Zogho stretto',
        name: 'Тесная игра',
        text: 'Скрещение, в котором прямой удар невозможен: захваты рук и меча, удары навершием, обезоруживания.'
      }
    ],
    note: 'Одни исследователи читают это как две дистанции, другие — как «свободу бить» или её отсутствие. Чаще всего обе трактовки сходятся на практике.'
  }
]

export type ZoneId = 'far' | 'long' | 'middle' | 'close' | 'grapple'

export interface Zone {
  id: ZoneId
  name: string
  /** Расстояние между бойцами (от центра до центра стойки), метры: [от, до) */
  from: number
  to: number
  text: string
  /** Как эта дистанция называется в школах */
  phase: { german: string; fiore: string }
  /** Что здесь работает (id приёмов) */
  actions: string[]
  /** Пример (id сцены) */
  demo: string
  tip: string
  /** Цвет полосы */
  tone: string
}

export const DIST_MIN = 1.0
export const DIST_MAX = 3.8

export const ZONES: Zone[] = [
  {
    id: 'grapple',
    name: 'Борьба',
    from: DIST_MIN,
    to: 1.2,
    text: 'Руки противника и его рукоять — в зоне досягаемости. Мечом бить неудобно, работают захваты, навершие, броски.',
    phase: { german: 'Ringen am Schwert', fiore: 'Zogho stretto' },
    actions: ['durchlaufen', 'colpo-di-pomo', 'hende-druecken'],
    demo: 'durchlaufen',
    tip: 'Не задерживайтесь: если вы не начали захват первым, отходите с ударом или срезом.',
    tone: 'bg-rose-500'
  },
  {
    id: 'close',
    name: 'Ближняя',
    from: 1.2,
    to: 1.8,
    text: 'Клинки скрещены у середины или у сильной части. Прямой удар закрыт: идут навивание, срезы, давление на руки.',
    phase: { german: 'Krieg', fiore: 'Zogho stretto' },
    actions: ['winden', 'haengen', 'schnitt', 'abschneiden', 'incrosare'],
    demo: 'winden',
    tip: 'Чувствуйте связку: на сильное давление — навивание или уход, на слабое — прямо внутрь.',
    tone: 'bg-orange-500'
  },
  {
    id: 'middle',
    name: 'Средняя',
    from: 1.8,
    to: 2.4,
    text: 'Остриё достаёт без шага или с полушагом. Здесь происходит первое касание клинков и решается, кто «до».',
    phase: { german: 'Zufechten → Krieg', fiore: 'Zogho largo' },
    actions: ['stich', 'zucken', 'abnehmen', 'duplieren', 'mutieren', 'scambiar-di-punta'],
    demo: 'zucken',
    tip: 'Самая опасная дистанция: здесь легко получить обоюдный удар. Не стойте — либо атакуйте, либо уходите.',
    tone: 'bg-amber-500'
  },
  {
    id: 'long',
    name: 'Длинная',
    from: 2.4,
    to: 3.0,
    text: 'Удар достаёт только с полным шагом. Это дистанция первого удара: мастерские удары, атаки «в до».',
    phase: { german: 'Zufechten', fiore: 'Zogho largo' },
    actions: ['zornhau', 'krumphau', 'zwerchhau', 'schielhau', 'scheitelhau', 'fendente', 'punta'],
    demo: 'zornhau',
    tip: 'Шаг и удар — одно движение: клинок и нога приходят вместе. Если нога уйдёт раньше, противник увидит атаку заранее.',
    tone: 'bg-lime-500'
  },
  {
    id: 'far',
    name: 'Вне дистанции',
    from: 3.0,
    to: DIST_MAX,
    text: 'Ни один удар не достаёт. Время подхода: смена стоек, провокации, финты, выбор момента для входа.',
    phase: { german: 'Zufechten', fiore: '—' },
    actions: ['passo', 'accrescere', 'step-offline', 'fehler'],
    demo: 'accrescere',
    tip: 'Входите в дистанцию сразу с атакой или с прикрытием: медленный вход — подарок противнику.',
    tone: 'bg-emerald-500'
  }
]

export const zoneAt = (d: number): Zone =>
  ZONES.find((z) => d >= z.from && d < z.to) ?? (d < DIST_MIN ? ZONES[0] : ZONES[ZONES.length - 1])

export const PHASE_SOURCES: SourceRef[] = [
  {
    treatise: 'Joachim Meyer, 1570 — перевод Garber и Chidester (черновик)',
    folio: '[1.01r] гл. 1: начало, середина и конец; гл. 6: об отходе',
    url: 'https://wiktenauer.com/images/7/76/Meyer_1570_sword_draft_translation_(Garber-Chidester).pdf'
  },
  fioreNarrow('Here begins the play of the sword in two hands', 'Getty 27v — начало тесной игры'),
  {
    treatise: 'Guy Windsor, «Freedom to Strike: a lengthy discussion of largo and stretto»',
    folio: 'современный разбор',
    url: 'https://guywindsor.net/2018/06/freedom-to-strike-a-lengthy-discussion-of-largo-and-stretto/'
  },
  {
    treatise: 'Science and Fiction — «Phases of an exchange, transitions and control»',
    folio: 'современный разбор',
    url: 'https://science-and-fiction.org/swordfighting/phases.html'
  }
]
