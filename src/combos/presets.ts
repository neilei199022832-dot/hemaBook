import type { SourceRef } from '../models/hema'
import { meyer, ringeck } from '../data/sources'

export interface ComboPreset {
  id: string
  title: string
  /** Одной фразой — в чём идея */
  summary: string
  description: string
  startGuard: string
  steps: string[]
  sources: SourceRef[]
}

/** Известные серии из немецкой традиции и одна современная (мельница) */
export const PRESETS: ComboPreset[] = [
  {
    id: 'zornort',
    title: 'Zornhau → Zornort',
    summary: 'Удар гнева навстречу и сразу остриё в лицо.',
    description:
      'Первая и самая известная пьеса Лихтенауэра. Противник бьёт сверху — Zornhau сбивает его клинок, а если он мягок в связке, остриё просто идёт вперёд в лицо.',
    startGuard: 'vom-tag',
    steps: ['zornhau', 'zornort'],
    sources: [ringeck('This is the wrath-cut with its plays', 27)]
  },
  {
    id: 'abnehmen',
    title: 'Zornhau → Abnehmen',
    summary: 'Против жёсткой связки — снять клинок и рубить с другой стороны.',
    description:
      'Продолжение той же пьесы: противник после Zornhau жёстко давит, остриё не пройти. Клинок снимается вверх и бьёт в голову с другой стороны.',
    startGuard: 'vom-tag',
    steps: ['zornhau', 'oppPress', 'abnehmen'],
    sources: [ringeck('Be strong in turn', 29)]
  },
  {
    id: 'winden',
    title: 'Zornhau → Winden → укол',
    summary: 'Связка, навивание в Ochs и укол сверху.',
    description:
      'Если остриё сразу не проходит, рукоять поднимается и клинок навивается в связке, не теряя контакта. Остриё оказывается сверху и колет в лицо.',
    startGuard: 'vom-tag',
    steps: ['zornhau', 'winden', 'windStich'],
    sources: [ringeck('How one shall properly find cuts and thrusts in all windings', 33)]
  },
  {
    id: 'duplieren',
    title: 'Жёсткая связка → Duplieren',
    summary: 'Противник давит — короткое лезвие за его клинок.',
    description:
      'Против сильной связки Лихтенауэр учит удвоению: не отходя, удар коротким лезвием за клинок противника в голову. Если верх закрыт — Mutieren вниз.',
    startGuard: 'vom-tag',
    steps: ['zornhau', 'oppPress', 'duplieren'],
    sources: [ringeck('The doubling', 39), ringeck('Note the mutating', 39)]
  },
  {
    id: 'zwerch',
    title: 'Zwerchhau по отверстиям',
    summary: 'Поперечный удар справа, слева и вниз — пока противник не откроется.',
    description:
      'Рингек описывает, как поперечным ударом поразить все четыре отверстия за один подход. Противник закрывается от Zwerchhau справа — следующий идёт слева, а когда он закрывает верх, удар уходит вниз.',
    startGuard: 'vom-tag',
    steps: ['zwerchR', 'zwerchL', 'unterhau'],
    sources: [ringeck('strike to the four openings in one entry using the crosswise cut')]
  },
  {
    id: 'krump',
    title: 'Krumphau → Durchwechseln',
    summary: 'Кривой удар на клинок, а когда противник отвечает — перевод острия.',
    description:
      '«Не кривись, бей коротко, переводи» — из пьес Krumphau. Если удар пришёлся на клинок и противник давит в ответ, остриё уходит под его клинок и колет с другой стороны.',
    startGuard: 'vom-tag',
    steps: ['krumphau', 'durchwechseln'],
    sources: [ringeck("Don't crook, cut short", 46)]
  },
  {
    id: 'vornach',
    title: 'Vorschlag — Nachschlag',
    summary: 'Первый удар заставляет закрыться, второй идёт в открывшееся место.',
    description:
      'Основа подхода Мейера: первый удар (Vorschlag) не обязан попасть — он вынуждает противника защититься. Пока он закрывает верх, второй удар (Nachschlag) идёт вниз.',
    startGuard: 'vom-tag',
    steps: ['oberhau', 'unterhau'],
    sources: [meyer('indes')]
  },
  {
    id: 'mill',
    title: 'Мельница → укол',
    summary: 'Давить вращением и оборвать его уколом.',
    description:
      'Современное упражнение, не из трактатов: мельница держит противника на дистанции, а ценность её — в резком выходе. Противник ждёт очередную дугу, а приходит прямой укол.',
    startGuard: 'vom-tag',
    steps: ['muehle', 'muehleStich'],
    sources: []
  }
]
