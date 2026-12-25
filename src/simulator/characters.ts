import type { GuardName } from '@/fencing/poses'
import type { FightOption, Rating } from './types'

/**
 * Характер автоматического противника. Он не делает «правильный» ход, а ведёт себя как
 * один из типов из раздела «Стратегия»: защитник отступает и ставит защиты, агрессор
 * давит и рубит, контратакующий ждёт удара и т. д.
 */
export type CharacterId = 'random' | 'master' | 'defender' | 'aggressor' | 'counter' | 'feinter' | 'strong' | 'distance'

export type Tag = 'attack' | 'counter' | 'retreat' | 'block' | 'press' | 'indirect' | 'wait' | 'reach'

/** Теги вариантов эмулятора по id хода */
const TAGS: Record<string, Tag[]> = {
  oberhau: ['attack'],
  unterhau: ['attack'],
  muehle: ['attack', 'indirect'],
  windup: ['attack'],
  break: ['attack'],
  stich: ['attack', 'reach'],
  counter: ['attack'],
  stepIn: ['attack', 'press'],
  zornhau: ['counter', 'attack'],
  zwerchhau: ['counter'],
  krumphau: ['counter'],
  absetzen: ['counter', 'block', 'reach'],
  ueberlaufen: ['counter'],
  nachreisen: ['counter', 'attack', 'reach'],
  ansetzen: ['counter', 'reach'],
  versetzen: ['block'],
  block: ['block'],
  retreat: ['retreat'],
  press: ['press'],
  pushBack: ['press'],
  keepPushing: ['press'],
  durchlaufen: ['press'],
  zucken: ['indirect'],
  abnehmen: ['indirect'],
  duplieren: ['indirect'],
  mutieren: ['indirect'],
  winden: ['indirect'],
  windBack: ['indirect'],
  wait: ['wait'],
  stepBack: ['retreat'],
  approach: ['press'],
  intoPrep: ['counter', 'attack'],
  hesitate: ['wait']
}

export const tagsOf = (o: FightOption): Tag[] => (o.id.startsWith('guard-') ? ['wait'] : (TAGS[o.id] ?? []))

/** Насколько правильность хода влияет на выбор: характер важнее, но совсем плохие ходы реже */
const SKILL: Record<Rating, number> = { best: 4, good: 3, risky: 1.5, bad: 1 }

export interface Character {
  id: CharacterId
  name: string
  /** Как он себя ведёт */
  text: string
  /** Тип противника в разделе «Стратегия» */
  strategy?: string
  /** Множители по тегам; ход без тегов из этого списка — ×1, при нескольких — наибольший */
  likes: Partial<Record<Tag, number>>
  /** В какие стойки он переходит, когда выжидает; не задано — в любые */
  guards?: GuardName[]
}

export const CHARACTERS: Character[] = [
  {
    id: 'random',
    name: 'Обычный',
    text: 'Чаще выбирает верные ходы, но иногда ошибается.',
    likes: {}
  },
  {
    id: 'master',
    name: 'Мастер',
    text: 'Всегда выбирает лучший ход. Проверка, знаете ли вы ответы.',
    likes: {}
  },
  {
    id: 'defender',
    name: 'Защитник',
    text: 'Ждёт, отступает и ставит защиты. Сам атакует редко.',
    strategy: 'defender',
    guards: ['pflug', 'alber', 'langort'],
    likes: { retreat: 6, block: 5, wait: 5, attack: 0.3, press: 0.3 }
  },
  {
    id: 'aggressor',
    name: 'Агрессор',
    text: 'Рубит первым и давит. Почти не отступает и не ждёт.',
    strategy: 'aggressor',
    likes: { attack: 6, press: 5, retreat: 0.1, wait: 0.05, block: 0.4 }
  },
  {
    id: 'counter',
    name: 'Контратакующий',
    text: 'Отдаёт инициативу и бьёт навстречу вашему удару.',
    strategy: 'counter',
    guards: ['alber', 'nebenhut'],
    likes: { counter: 7, wait: 5, attack: 0.4, press: 0.4 }
  },
  {
    id: 'feinter',
    name: 'Финтёр',
    text: 'Не идёт напрямую: навивания, рывки, удары за клинок.',
    strategy: 'feinter',
    guards: ['ochs', 'pflug', 'vomTag'],
    likes: { indirect: 7, wait: 2, press: 0.3 }
  },
  {
    id: 'strong',
    name: 'Силовик',
    text: 'Давит в связке, блокирует, лезет в ближний бой.',
    strategy: 'strong',
    likes: { press: 7, block: 3, attack: 2, retreat: 0.15, indirect: 0.4 }
  },
  {
    id: 'distance',
    name: 'Игрок дистанцией',
    text: 'Держится на расстоянии: отходит, колет и бьёт вдогонку.',
    strategy: 'distance',
    guards: ['langort', 'pflug'],
    likes: { retreat: 5, reach: 6, counter: 3, wait: 2, press: 0.2 }
  }
]

export const characterOf = (id: string) => CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0]

/** Есть ли смысл предлагать характеру смену стойки (ожидание) */
export const likesWaiting = (c: Character) => (c.likes.wait ?? 0) > 1

/** Вес хода для характера */
export function weightFor(c: Character, o: FightOption, bestScore: number, score: (r: Rating) => number): number {
  if (c.id === 'master') return score(o.rating) === bestScore ? 1 : 0
  const known = tagsOf(o)
    .map((t) => c.likes[t])
    .filter((f): f is number => f !== undefined)
  const factor = known.length ? Math.max(...known) : 1
  return SKILL[o.rating] * factor
}

/** Случайный выбор с весами */
export function pickWeighted<T>(items: T[], weight: (x: T) => number): T | undefined {
  const ws = items.map(weight)
  const total = ws.reduce((s, w) => s + w, 0)
  if (total <= 0) return items[0]
  let r = Math.random() * total
  for (let i = 0; i < items.length; i++) {
    r -= ws[i]
    if (r <= 0) return items[i]
  }
  return items[items.length - 1]
}
