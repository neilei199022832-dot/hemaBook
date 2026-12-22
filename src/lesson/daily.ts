import { answersOf, breaksAlso, otherSchool, sameLook, sameWord, worksAlso } from '@/lesson/ambiguous'
import { isGuard, type Guard, type HemaTerm, type MistakeDemo, type Technique, type TechniqueKind } from '@/models/hema'
import { scenes } from '@/fencing/scenes'

/**
 * «Урок дня»: стойка, четыре атаки из неё, атака, которая ломает стойку, и стойка, из которой её проводят,
 * затем вопросы по биомеханике и ошибкам и самопроверка по пройденному.
 *
 * Урок строится раз в день и детерминированно (генератор случайных чисел засеян датой), а выбор тем
 * смещён к слабым местам ученика: ошибкам в ответах и неизученным стойкам и приёмам.
 */

/** Вид вопроса; первые пять совпадают с видами самопроверки, чтобы статистика была общей */
export type LessonQKind =
  | 'animation'
  | 'translate'
  | 'fromGuard'
  | 'brokenBy'
  | 'counters'
  | 'biomechPower'
  | 'mistakeSpot'
  | 'mistakeAnim'
  | 'mistakeWhy'

export const LESSON_Q_LABEL: Record<LessonQKind, string> = {
  animation: 'Узнать по анимации',
  translate: 'Перевод термина',
  fromGuard: 'Приёмы из стойки',
  brokenBy: 'Что ломает стойку',
  counters: 'Против чего работает',
  biomechPower: 'Биомеханика: откуда сила',
  mistakeSpot: 'Найти ошибку',
  mistakeAnim: 'Ошибка на анимации',
  mistakeWhy: 'Чем вредна ошибка'
}

export interface LessonOption {
  id: string
  title: string
  sub?: string
}

/** Вопрос хранится в localStorage целиком, поэтому в нём только простые данные */
export interface LessonQuestion {
  kind: LessonQKind
  /** Стойка или приём, к которому относится вопрос (для статистики и ссылки) */
  subject: string
  prompt: string
  options: LessonOption[]
  correct: string[]
  multi?: boolean
  explain: string
  /** Анимация к вопросу: сцена термина, при необходимости — с показом ошибки */
  scene?: { term: string; mistake?: Pick<MistakeDemo, 'kind' | 'at' | 'label'> }
  /** Вопрос на повторение темы из прошлых уроков */
  review?: boolean
}

export interface DailyLesson {
  /** Версия генератора (у старых уроков нет) */
  v?: number
  /** Дата урока, YYYY-MM-DD по местному времени */
  date: string
  guard: string
  attacks: string[]
  /** Атака, которая ломает стойку урока, и стойка, из которой её проводят */
  /**
   * Противодействие: приём, который ломает стойку, и стойка, из которой его проводят.
   * Если для стойки это неизвестно, — ответ на её атаку: answers — какую атаку стойки он встречает
   */
  counter: { attack: string; guard?: string; answers?: string } | null
  theory: LessonQuestion[]
  check: LessonQuestion[]
  /** Почему выбраны эти темы — коротко, для ученика */
  reason: string
}

/** Сведения об ученике, на которых строится урок */
export interface LearnerModel {
  guards: Guard[]
  techniques: Technique[]
  getTerm: (id: string) => HemaTerm | undefined
  /** Очки изучения, 0…100 */
  score: (id: string) => number
  /** Пора повторить */
  due: (id: string) => boolean
  /** Ответы по стойкам и приёмам: сколько всего и сколько неверных, время последнего */
  answers: Map<string, { total: number; wrong: number; last: number }>
  /** Темы уроков последних дней: дата → id стоек и приёмов */
  recent: Record<string, string[]>
}

// ── Случайность, засеянная датой ──────────────────────────────────────

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function hashString(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

/** mulberry32 */
function makeRng(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Rng = () => number
const shuffle = <T>(rng: Rng, a: T[]) => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
const uniq = <T>(a: T[]) => [...new Set(a)]

// ── Слабые места ─────────────────────────────────────────────────────

const DAY = 86_400_000

/**
 * Насколько тема нуждается в повторении: ошибки (свежие весят больше), неизученность,
 * отсутствие ответов вообще. Темы последних уроков отодвигаются, чтобы уроки не повторялись.
 */
export function weakness(id: string, m: LearnerModel, today: string): number {
  let w = 0
  const a = m.answers.get(id)
  if (a) {
    const age = (Date.now() - a.last) / DAY
    const fresh = age < 14 ? 1 : 0.5
    w += (a.wrong / Math.max(1, a.total)) * 3 * fresh + Math.min(a.wrong, 5) * 0.4
  } else {
    w += 1
  }
  w += 1.5 * (1 - m.score(id) / 100)
  if (m.due(id)) w += 1
  for (const [date, ids] of Object.entries(m.recent)) {
    if (date === today || !ids.includes(id)) continue
    const days = (Date.parse(today) - Date.parse(date)) / DAY
    if (days <= 3) w -= 2.5 / days
  }
  return w
}

/** Приём проводится с атакой — то, что ученик сам наносит из стойки */
export const ATTACK_KINDS: TechniqueKind[] = ['strike', 'masterStrike', 'thrust', 'feint', 'cut']

const sameSchool = (a: HemaTerm, b: HemaTerm) => a.tradition.some((x) => b.tradition.includes(x))

/** Приёмы той же школы, которые работают против одной из атак стойки: приём и атака, на которую он отвечает */
function answersTo(g: Guard, attackIds: string[], m: LearnerModel) {
  const out: { t: Technique; attack: Technique }[] = []
  for (const t of m.techniques) {
    if (t.kind === 'footwork' || !sameSchool(g, t)) continue
    const hit = answersOf(t).find((id) => attackIds.includes(id) && id !== t.id)
    const attack = hit ? m.getTerm(hit) : undefined
    if (attack && !isGuard(attack)) out.push({ t, attack })
  }
  return out
}

export function techniquesFrom(g: Guard, techniques: Technique[]) {
  return techniques.filter(
    (t) => t.kind !== 'footwork' && sameSchool(g, t) && (g.techniques.includes(t.id) || t.fromGuards.includes(g.id))
  )
}

// ── Сборка урока ─────────────────────────────────────────────────────

/** salt — школа: у каждой школы в один день свой случайный выбор */
/** Версия генератора: урок старой версии пересобирается, если его шаг «Противодействие» ещё не пройден */
export const LESSON_VERSION = 3

export function buildLesson(m: LearnerModel, date = todayKey(), salt = ''): DailyLesson | null {
  const rng = makeRng(hashString(`hema-lesson:${date}${salt ? ':' + salt : ''}`))
  const w = (id: string) => weakness(id, m, date) + rng() * 0.6

  // 1. Стойка: сама слабая, со слабыми атаками и с известной угрозой
  const candidates = m.guards
    .map((g) => {
      const attacks = techniquesFrom(g, m.techniques).filter((t) => ATTACK_KINDS.includes(t.kind))
      const threats = g.brokenBy.filter((id) => m.getTerm(id))
      if (attacks.length < 2) return null
      // Нет известной угрозы — годится и известный ответ на её атаку
      const answerable = !threats.length && answersTo(g, attacks.map((t) => t.id), m).length > 0
      const atkW = attacks.map((t) => w(t.id)).sort((a, b) => b - a)
      const top = atkW.slice(0, 4)
      // В уроке до четырёх атак: стойки, из которых их меньше, берутся только если они намного слабее остальных
      const short = 4 - Math.min(attacks.length, 4)
      const score = w(g.id) + top.reduce((s, x) => s + x, 0) / top.length + (threats.length ? 0.8 : answerable ? 0.5 : 0) - short * 1.5
      return { g, score }
    })
    .filter((x): x is { g: Guard; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
  if (!candidates.length) return null
  // Из трёх лучших — случайно, но со смещением к первому
  const top3 = candidates.slice(0, 3)
  const roll = rng()
  const guard = (roll < 0.6 ? top3[0] : roll < 0.85 ? (top3[1] ?? top3[0]) : (top3[2] ?? top3[0])).g

  // 2. До четырёх атак из неё: сначала слабые
  const fromG = techniquesFrom(guard, m.techniques)
  const ranked = (list: Technique[]) => list.map((t) => ({ t, s: w(t.id) })).sort((a, b) => b.s - a.s).map((x) => x.t)
  // Только удары, уколы и финты: защиты и ответы из стойки не атаки, их урок перечисляет отдельно.
  // Если атак меньше четырёх, урок короче, а не добирается защитами
  const attacks = ranked(fromG.filter((t) => ATTACK_KINDS.includes(t.kind))).slice(0, 4)

  // 3. Что противостоит стойке: атака, которая её ломает, и стойка, из которой её проводят
  const breakers = uniq([...guard.brokenBy, ...m.techniques.filter((t) => answersOf(t).includes(guard.id)).map((t) => t.id)])
    .map((id) => m.getTerm(id))
    .filter((t): t is Technique => !!t && !isGuard(t) && !attacks.some((a) => a.id === t.id))
  let counterAttack: Technique | undefined = breakers.sort((a, b) => w(b.id) - w(a.id))[0]
  let answers: Technique | undefined
  if (!counterAttack) {
    // Ломающий приём не указан (так у стоек Фиоре): берём ответ на атаку стойки — сперва на атаки урока
    const lessonIds = attacks.map((t) => t.id)
    const pool = [lessonIds, fromG.map((t) => t.id)].map((ids) => answersTo(guard, ids, m).filter((x) => !lessonIds.includes(x.t.id)))
    // Предпочитаем приёмы с известной стойкой: в уроке видно, откуда ждать ответа
    const hasGuard = (t: Technique) => t.fromGuards.length > 0 || m.guards.some((g) => g.techniques.includes(t.id))
    const score = (t: Technique) => w(t.id) + (hasGuard(t) ? 1.5 : 0)
    const found = (pool[0].length ? pool[0] : pool[1]).sort((a, b) => score(b.t) - score(a.t))[0]
    counterAttack = found?.t
    answers = found?.attack
  }
  let counter: DailyLesson['counter'] = null
  if (counterAttack) {
    const opp = uniq([
      ...counterAttack.fromGuards,
      ...m.guards.filter((g) => g.techniques.includes(counterAttack.id)).map((g) => g.id)
    ])
      .map((id) => m.getTerm(id))
      .filter((g): g is Guard => !!g && isGuard(g) && g.id !== guard.id)
      .sort((a, b) => w(b.id) - w(a.id))[0]
    counter = { attack: counterAttack.id, guard: opp?.id, ...(answers ? { answers: answers.id } : {}) }
  }

  const lessonTerms = uniq([guard.id, ...attacks.map((t) => t.id), counter?.attack, counter?.guard].filter(Boolean) as string[])
    .map((id) => m.getTerm(id)!)
    .filter(Boolean)

  const qb = new QuestionBuilder(m, rng)
  const theory = qb.theory(lessonTerms, w)
  const check = qb.check(guard, attacks, counter, lessonTerms, w, date)

  const weakCount = lessonTerms.filter((t) => (m.answers.get(t.id)?.wrong ?? 0) > 0).length
  const newCount = lessonTerms.filter((t) => m.score(t.id) < 80).length
  const reason =
    weakCount > 0
      ? `В уроке ${weakCount} ${plural(weakCount, 'тема', 'темы', 'тем')}, где были ошибки; ещё не освоено: ${newCount}.`
      : newCount > 0
        ? `Ещё не освоено тем урока: ${newCount}.`
        : 'Все темы урока уже освоены — это повторение.'

  return { v: LESSON_VERSION, date, guard: guard.id, attacks: attacks.map((t) => t.id), counter, theory, check, reason }
}

export const plural = (n: number, one: string, few: string, many: string) => {
  const d = n % 10
  const h = n % 100
  if (d === 1 && h !== 11) return one
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few
  return many
}

const sentences = (s: string) => s.match(/[^.!?]+[.!?]+/g)?.map((x) => x.trim()) ?? [s.trim()]
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const termOption = (t: HemaTerm, ru = false): LessonOption =>
  ru ? { id: t.id, title: t.name.ru } : { id: t.id, title: t.name.original, sub: t.name.ru }

/** Что нужно знать об учебнике, чтобы задавать вопросы */
type TermSource = Pick<LearnerModel, 'guards' | 'techniques' | 'getTerm'>

/**
 * Экзамен: n вопросов по темам ids. Темы идут по кругу, виды вопросов чередуются,
 * чтобы экзамен не свёлся к переводу терминов. known — пройденные темы: верный ответ всегда из них.
 */
export function buildExam(m: TermSource, ids: string[], n: number, known: string[] = ids, seed = Date.now()): LessonQuestion[] {
  const rng = makeRng(seed >>> 0)
  const qb = new QuestionBuilder(m, rng)
  const passed = new Set(known)
  const terms = shuffle(rng, ids).map((id) => m.getTerm(id)).filter((t): t is HemaTerm => !!t)
  const makers: ((t: HemaTerm) => LessonQuestion | null)[] = shuffle(rng, [
    (t) => qb.animation(t),
    (t) => (isGuard(t) ? qb.brokenBy(t, passed) : qb.worksAgainst(t, passed)),
    (t) => qb.mistakeSpot(t),
    (t) => qb.mistakeAnim(t),
    (t) => qb.biomechPower(t),
    (t) => qb.translate(t)
  ])
  const out: LessonQuestion[] = []
  // Не больше makers.length кругов: за это время каждая тема пробует каждый вид
  for (let lap = 0; lap < makers.length && out.length < n; lap++)
    for (const [i, t] of terms.entries()) {
      if (out.length >= n) break
      const q = makers[(i + lap) % makers.length](t)
      if (q) out.push(q)
    }
  return shuffle(rng, out)
}

class QuestionBuilder {
  constructor(
    private m: TermSource & Partial<LearnerModel>,
    private rng: Rng
  ) {}

  private get pool(): HemaTerm[] {
    return [...this.m.guards, ...this.m.techniques]
  }

  /** Правильный ответ и три отвлекающих той же традиции и того же вида (стойка к стойке) */
  private termOptions(correct: HemaTerm, exclude: Set<string>, ru = false) {
    const free = this.pool.filter((t) => t.id !== correct.id && !exclude.has(t.id) && !otherSchool(t, correct))
    const same = free.filter((t) => isGuard(t) === isGuard(correct))
    const other = free.filter((t) => isGuard(t) !== isGuard(correct))
    const wrong = [...shuffle(this.rng, same), ...shuffle(this.rng, other)].slice(0, 3)
    return shuffle(this.rng, [correct, ...wrong]).map((t) => termOption(t, ru))
  }

  /** Все ошибки с анимацией в учебнике — по одной на вид */
  private allMistakes(): MistakeDemo[] {
    const byKind = new Map<string, MistakeDemo>()
    for (const t of this.pool) for (const mk of t.biomech?.mistakes ?? []) if (!byKind.has(mk.kind)) byKind.set(mk.kind, mk)
    return [...byKind.values()]
  }

  // ── Биомеханика и ошибки ──

  private namesRe?: RegExp
  /** Названия стоек и приёмов в тексте выдают ответ — их не должно быть в вариантах */
  private get names() {
    this.namesRe ??= new RegExp(
      uniq(
        this.pool.flatMap((t) => [
          t.name.original,
          ...(t.name.aliases ?? []),
          // Русские названия из одного слова («Укол») — обычные слова, их не трогаем
          ...(t.name.ru.includes(' ') ? [t.name.ru] : [])
        ])
      )
        .filter((n) => n.length > 2)
        .sort((a, b) => b.length - a.length)
        .map(escapeRe)
        .join('|'),
      'gi'
    )
    return this.namesRe
  }
  /** Первая фраза (в ней суть, а дальше она подхватывается «этой», «из неё»), названия — под многоточием */
  private neutral(text: string) {
    return sentences(text)[0].replace(this.names, '…')
  }

  biomechPower(t: HemaTerm): LessonQuestion | null {
    const power = t.biomech?.power
    if (!power) return null
    const right = this.neutral(power)
    const others = uniq(
      this.pool
        .filter((x) => x.id !== t.id && x.biomech?.power && isGuard(x) === isGuard(t))
        .map((x) => this.neutral(x.biomech!.power))
        .filter((s) => s !== right)
    )
    if (others.length < 3) return null
    const opts = shuffle(this.rng, [right, ...shuffle(this.rng, others).slice(0, 3)])
    return {
      kind: 'biomechPower',
      subject: t.id,
      prompt: `${isGuard(t) ? 'Что держит стойку' : 'Откуда берётся сила в приёме'} ${t.name.original}?`,
      options: opts.map((s, i) => ({ id: `o${i}`, title: s })),
      correct: [`o${opts.indexOf(right)}`],
      explain: power
    }
  }

  /** Отличить ошибки от правильного исполнения */
  mistakeSpot(t: HemaTerm): LessonQuestion | null {
    const errors = uniq([...(t.mistakes ?? []), ...(t.biomech?.errors ?? [])])
    const good = t.keyPoints ?? []
    if (errors.length < 1 || good.length < 2) return null
    const nErr = Math.min(errors.length, good.length >= 4 ? 2 : 1)
    const errs = shuffle(this.rng, errors).slice(0, nErr)
    const goods = shuffle(this.rng, good).slice(0, Math.min(good.length, 5 - nErr))
    const opts = shuffle(this.rng, [...errs.map((s) => ({ s, bad: true })), ...goods.map((s) => ({ s, bad: false }))])
    return {
      kind: 'mistakeSpot',
      subject: t.id,
      prompt: `Что из этого — ошибка в ${t.name.original}? Отметьте все ошибки.`,
      options: opts.map((o, i) => ({ id: `o${i}`, title: o.s })),
      correct: opts.map((o, i) => (o.bad ? `o${i}` : '')).filter(Boolean),
      multi: true,
      explain: `Ошибки: ${errs.join('; ')}. Остальное — правильное исполнение.`
    }
  }

  mistakeAnim(t: HemaTerm): LessonQuestion | null {
    const mine = t.biomech?.mistakes ?? []
    if (!mine.length || !scenes[t.id]) return null
    const shown = mine[Math.floor(this.rng() * mine.length)]
    const others = this.allMistakes().filter((x) => x.kind !== shown.kind && !mine.some((y) => y.kind === x.kind))
    if (others.length < 2) return null
    const opts = shuffle(this.rng, [shown, ...shuffle(this.rng, others).slice(0, 3)])
    return {
      kind: 'mistakeAnim',
      subject: t.id,
      prompt: `${t.name.original} выполнен с ошибкой. С какой?`,
      options: opts.map((x) => ({ id: x.kind, title: x.label })),
      correct: [shown.kind],
      explain: shown.explain,
      scene: { term: t.id, mistake: { kind: shown.kind, at: shown.at, label: shown.label } }
    }
  }

  mistakeWhy(t: HemaTerm): LessonQuestion | null {
    const mine = t.biomech?.mistakes ?? []
    if (!mine.length) return null
    const shown = mine[Math.floor(this.rng() * mine.length)]
    const others = this.allMistakes().filter((x) => x.kind !== shown.kind)
    if (others.length < 3) return null
    const opts = shuffle(this.rng, [shown, ...shuffle(this.rng, others).slice(0, 3)])
    return {
      kind: 'mistakeWhy',
      subject: t.id,
      prompt: `Чем вредна ошибка «${shown.label}» в ${t.name.original}?`,
      options: opts.map((x) => ({ id: x.kind, title: x.explain })),
      correct: [shown.kind],
      explain: shown.explain
    }
  }

  /** Четыре вопроса по биомеханике и ошибкам, сначала о слабых темах урока */
  theory(terms: HemaTerm[], w: (id: string) => number): LessonQuestion[] {
    const order = [...terms].sort((a, b) => w(b.id) - w(a.id))
    const makers = [
      (t: HemaTerm) => this.biomechPower(t),
      (t: HemaTerm) => this.mistakeAnim(t),
      (t: HemaTerm) => this.mistakeSpot(t),
      (t: HemaTerm) => this.mistakeWhy(t)
    ]
    const out: LessonQuestion[] = []
    const usedTerms = new Set<string>()
    // Каждый вид — по разу, о разных темах; если для вида нет данных — пропускаем
    for (const make of makers) {
      for (const t of order) {
        if (usedTerms.has(t.id)) continue
        const q = make(t)
        if (q) {
          out.push(q)
          usedTerms.add(t.id)
          break
        }
      }
    }
    return out
  }

  // ── Самопроверка по уроку и повторение ──

  animation(t: HemaTerm, review = false): LessonQuestion | null {
    if (!scenes[t.id]) return null
    return {
      kind: 'animation',
      subject: t.id,
      prompt: 'Что показано на анимации?',
      options: this.termOptions(t, sameLook(t.id)),
      correct: [t.id],
      explain: t.summary,
      scene: { term: t.id },
      review
    }
  }

  translate(t: HemaTerm, review = false): LessonQuestion {
    return {
      kind: 'translate',
      subject: t.id,
      prompt: `Как переводится «${t.name.original}»?`,
      options: this.termOptions(t, sameWord(t.id), true),
      correct: [t.id],
      explain: t.summary,
      review
    }
  }

  /** Что ломает стойку; верный ответ — из пройденного */
  brokenBy(g: Guard, passed: Set<string>): LessonQuestion | null {
    const right = shuffle(this.rng, g.brokenBy.filter((id) => passed.has(id))).map((id) => this.m.getTerm(id)).find((x) => !!x)
    if (!right) return null
    return {
      kind: 'brokenBy',
      subject: g.id,
      prompt: `Что ломает стойку ${g.name.original}?`,
      options: this.termOptions(right, breaksAlso(g, this.m.techniques)),
      correct: [right.id],
      explain: `${right.name.original} — ${right.summary}`
    }
  }

  /** Против чего работает приём; верный ответ — из пройденного */
  worksAgainst(t: Technique, passed: Set<string>): LessonQuestion | null {
    const right = shuffle(this.rng, answersOf(t).filter((id) => passed.has(id))).map((id) => this.m.getTerm(id)).find((x) => !!x)
    if (!right) return null
    return {
      kind: 'counters',
      subject: t.id,
      prompt: `Против чего работает ${t.name.original}?`,
      options: this.termOptions(right, worksAlso(t)),
      correct: [right.id],
      explain: `${t.name.original}: ${t.summary}`
    }
  }

  check(
    guard: Guard,
    attacks: Technique[],
    counter: DailyLesson['counter'],
    terms: HemaTerm[],
    w: (id: string) => number,
    date: string
  ): LessonQuestion[] {
    const out: LessonQuestion[] = []
    const get = (id?: string) => (id ? this.m.getTerm(id) : undefined)

    // Какие приёмы из стойки: верные — атаки урока
    const all = techniquesFrom(guard, this.m.techniques)
    const allIds = new Set(all.map((t) => t.id))
    const wrong = shuffle(
      this.rng,
      this.m.techniques.filter((t) => t.kind !== 'footwork' && sameSchool(guard, t) && !allIds.has(t.id) && t.fromGuards.length > 0)
    ).slice(0, 3)
    if (wrong.length >= 2) {
      out.push({
        kind: 'fromGuard',
        subject: guard.id,
        prompt: `Какие из этих приёмов выполняются из стойки ${guard.name.original}? Отметьте все верные.`,
        options: shuffle(this.rng, [...attacks, ...wrong]).map((t) => termOption(t)),
        correct: attacks.map((t) => t.id),
        multi: true,
        explain: [
          ['атаки', all.filter((t) => ATTACK_KINDS.includes(t.kind))],
          ['защиты и ответы', all.filter((t) => !ATTACK_KINDS.includes(t.kind))]
        ]
          .filter(([, list]) => list.length)
          .map(([label, list]) => `${label}: ${(list as Technique[]).map((t) => t.name.original).join(', ')}`)
          .reduce((s, x, i) => (i ? `${s}; ${x}` : `Из ${guard.name.original} — ${x}`), '') + '.'
      })
    }

    // Что ломает стойку урока
    const { recent = {}, answers = new Map() } = this.m
    const ca = get(counter?.attack)
    const answered = get(counter?.answers)
    if (ca && answered) {
      // Ответ на атаку стойки: «против чего работает» с правильной атакой стойки
      out.push({
        kind: 'counters',
        subject: ca.id,
        prompt: `Против чего работает ${ca.name.original}?`,
        options: this.termOptions(answered, isGuard(ca) ? new Set([ca.id]) : worksAlso(ca)),
        correct: [answered.id],
        explain: `${ca.name.original} — ответ на ${answered.name.original}. ${ca.summary}`
      })
    } else if (ca) {
      out.push({
        kind: 'brokenBy',
        subject: guard.id,
        prompt: `Что ломает стойку ${guard.name.original}?`,
        options: this.termOptions(ca, breaksAlso(guard, this.m.techniques)),
        correct: [ca.id],
        explain: `${ca.name.original} — ${ca.summary}`
      })
    }
    // Против чего работает атака урока
    const withCounters = attacks.filter((t) => answersOf(t).some((id) => get(id)))
    const ct = withCounters.sort((a, b) => w(b.id) - w(a.id))[0]
    if (ct) {
      const answer = get(answersOf(ct).find((id) => get(id)))!
      out.push({
        kind: 'counters',
        subject: ct.id,
        prompt: `Против чего работает ${ct.name.original}?`,
        options: this.termOptions(answer, worksAlso(ct)),
        correct: [answer.id],
        explain: `${ct.name.original}: ${ct.summary}`
      })
    }

    // Узнать по анимации и перевод — по темам урока
    for (const t of shuffle(this.rng, terms)) {
      if (out.length >= 6) break
      const q = out.some((x) => x.kind === 'animation') ? this.translate(t) : (this.animation(t) ?? this.translate(t))
      if (!out.some((x) => x.subject === t.id && x.kind === q.kind)) out.push(q)
    }

    // Повторение: самые слабые темы вне урока — из прошлых уроков и прошлых ошибок
    const inLesson = new Set(terms.map((t) => t.id))
    const past = new Set(Object.entries(recent).filter(([d]) => d !== date).flatMap(([, ids]) => ids))
    const reviewPool = this.pool
      .filter((t) => !inLesson.has(t.id) && (past.has(t.id) || (answers.get(t.id)?.wrong ?? 0) > 0))
      .sort((a, b) => w(b.id) - w(a.id))
      .slice(0, 2)
    for (const t of reviewPool) out.push(this.animation(t, true) ?? this.translate(t, true))
    return out
  }
}
