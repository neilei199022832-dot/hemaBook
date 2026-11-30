import { GUARD_INFO, STRIKE_KIND, type GuardKey, type StrikeKind } from './classify'

/** Упражнение тренировки по командам: принять стойку или нанести удар */
export type DrillItem =
  | { kind: 'guard'; id: string; key: GuardKey; name: string; ru: string; hint: string; say: string }
  | { kind: 'strike'; id: string; accept: StrikeKind[]; name: string; ru: string; hint: string; say: string }

/** Как произносить немецкие названия русским голосом синтеза речи */
export const SPOKEN: Record<string, string> = {
  vomTag: 'Фом Таг',
  ochs: 'Окс',
  pflug: 'Пфлуг',
  alber: 'Альбер',
  langort: 'Лангорт',
  zornhut: 'Цорнхут',
  nebenhut: 'Небенхут',
  oberhau: 'Оберхау',
  unterhau: 'Унтерхау',
  stich: 'Штих',
  zwerchhau: 'Цверхау',
  zornhau: 'Цорнхау',
  scheitelhau: 'Шайтельхау'
}

export const DRILL_GUARDS: DrillItem[] = (Object.keys(GUARD_INFO) as GuardKey[]).map((key) => {
  const g = GUARD_INFO[key]
  return { kind: 'guard', id: g.term, key, name: g.name, ru: g.ru, hint: g.hint, say: `Стойка ${SPOKEN[key]}` }
})

const STRIKES: [string, string, string, string][] = [
  ['oberhau', 'Oberhau', 'Удар сверху', 'Из Vom Tag вниз на противника'],
  ['unterhau', 'Unterhau', 'Удар снизу', 'Снизу вверх, из низкой стойки'],
  ['stich', 'Stich', 'Укол', 'Остриё прямо вперёд'],
  ['zwerchhau', 'Zwerchhau', 'Поперечный удар', 'Руки высоко, клинок горизонтально'],
  ['zornhau', 'Zornhau', 'Удар гнева', 'Косой удар сверху справа'],
  ['scheitelhau', 'Scheitelhau', 'Удар по темени', 'Сверху, руки высоко и вперёд']
]

export const DRILL_STRIKES: DrillItem[] = STRIKES.map(([id, name, ru, hint]) => ({
  kind: 'strike',
  id,
  accept: STRIKE_KIND[id],
  name,
  ru,
  hint,
  say: `${ru}. ${SPOKEN[id]}`
}))

export const DRILL_ALL = [...DRILL_GUARDS, ...DRILL_STRIKES]

/** Сколько держать стойку, чтобы её засчитать, мс */
export const HOLD_MS = 700
/** Сколько держать «не ту» стойку, прежде чем подсказать, мс */
export const WRONG_MS = 1400
