import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import { useToday } from '@/composables/useToday'
import { todayKey } from '@/lesson/daily'

/**
 * Очки изучения стойки или приёма: 0 — не начинали, дальше от 1 до 100 %.
 *
 * Растут сами: немного за чтение статьи и заметно — за верные ответы. Снижаются за ошибки
 * и когда тему долго не трогали. Повторение по нарастающим промежуткам: ответил верно
 * в срок — следующий раз нескоро, ошибся — уже завтра.
 */
export interface MasteryEntry {
  /** Очки на момент последнего занятия */
  score: number
  /** Последнее занятие темой, мс: от него считается забывание */
  at: number
  /** Ступень повторения: номер промежутка в INTERVALS */
  stage: number
  /** Когда повторить, мс (местная полночь) */
  due: number
  /** День, когда засчитано чтение: не чаще раза в день */
  read?: string
}

/** Через сколько дней повторять на каждой ступени */
export const INTERVALS = [1, 1, 3, 7, 16, 35]
/** С этого порога тема считается освоенной */
export const MASTERED = 80
/** Одним чтением выше не подняться: дальше нужно отвечать */
export const READ_CAP = 30
const READ_GAIN = 10
const DAY = 86_400_000

const clamp = (n: number) => Math.min(100, Math.max(1, n))

/** Местная полночь через days дней: повторение открывается с утра, а не через ровно 24 часа */
function midnightIn(days: number, now: number) {
  const d = new Date(now)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days).getTime()
}

/** Очки с учётом забывания. До срока повторения не тают, потом — тем медленнее, чем выше ступень */
export function currentScore(e: MasteryEntry | undefined, now: number): number {
  if (!e) return 0
  const interval = INTERVALS[e.stage]
  const overdue = (now - e.at) / DAY - interval
  if (overdue <= 0) return e.score
  return clamp(e.score * 2 ** (-overdue / (interval * 2 + 7)))
}

export function afterAnswer(e: MasteryEntry | undefined, ok: boolean, now: number): MasteryEntry {
  const score = currentScore(e, now)
  const stage = e?.stage ?? 0
  if (!ok) {
    return { ...e, score: clamp(score - 8 - score * 0.2), at: now, stage: Math.max(0, stage - 2), due: midnightIn(1, now) }
  }
  // Ответ в срок закрепляет тему. Повторы раньше срока дают меньше и только до потолка ступени:
  // «Освоено» нельзя набрать зубрёжкой за один день
  const onTime = !e || stage === 0 || e.due <= now
  const ceiling = 40 + stage * 12
  const gain = onTime
    ? Math.max(5, (100 - score) * 0.25)
    : Math.max(0, Math.min(ceiling - score, (100 - score) * 0.08))
  const next = onTime ? Math.min(stage + 1, INTERVALS.length - 1) : stage
  return { ...e, score: clamp(score + gain), at: now, stage: next, due: onTime ? midnightIn(INTERVALS[next], now) : e!.due }
}

export function afterRead(e: MasteryEntry | undefined, now: number): MasteryEntry {
  const day = todayKey(new Date(now))
  if (e?.read === day) return e
  const score = currentScore(e, now)
  return {
    score: score >= READ_CAP ? score : Math.min(READ_CAP, score + READ_GAIN),
    at: now,
    stage: e?.stage ?? 0,
    // Прочитал новое — завтра проверим; срок уже начатой темы чтение не отодвигает
    due: e?.due ?? midnightIn(1, now),
    read: day
  }
}

/**
 * Промах в бою: приём сразу попадает в повторение. Очки снижаются меньше, чем за неверный ответ:
 * в бою ошибаются и те, кто приём знает.
 */
export function afterMiss(e: MasteryEntry | undefined, now: number): MasteryEntry {
  return { ...e, score: clamp(currentScore(e, now) * 0.9), at: now, stage: Math.max(0, (e?.stage ?? 0) - 1), due: now }
}

/** Первый запуск: переносим прежние отметки «Изучено» и ответы самопроверки */
function migrate(): Record<string, MasteryEntry> {
  const out: Record<string, MasteryEntry> = {}
  const now = Date.now()
  try {
    const kinds = JSON.parse(localStorage.getItem('hema-quiz-kinds') ?? '{}') as Record<
      string,
      Record<string, { right: number; total: number; last: number }>
    >
    const sums: Record<string, { right: number; total: number; last: number }> = {}
    for (const byTerm of Object.values(kinds))
      for (const [id, t] of Object.entries(byTerm)) {
        const s = (sums[id] ??= { right: 0, total: 0, last: 0 })
        s.right += t.right
        s.total += t.total
        s.last = Math.max(s.last, t.last)
      }
    for (const [id, s] of Object.entries(sums)) {
      if (!s.total) continue
      const rate = s.right / s.total
      const stage = rate >= 0.7 ? 2 : 1
      const at = s.last || now
      out[id] = { score: clamp(Math.min(70, s.right * 14) * rate), at, stage, due: midnightIn(INTERVALS[stage], at) }
    }
    const learned = JSON.parse(localStorage.getItem('hema-learned') ?? '[]') as string[]
    for (const id of learned) out[id] = { score: MASTERED, at: now, stage: 3, due: midnightIn(INTERVALS[3], now) }
  } catch {
    /* старых данных нет или они повреждены — начинаем с нуля */
  }
  return out
}

export const useMasteryStore = defineStore('mastery', () => {
  const fresh = typeof localStorage !== 'undefined' && localStorage.getItem('hema-mastery') === null
  const entries = useStorage<Record<string, MasteryEntry>>('hema-mastery', {})
  if (fresh) entries.value = migrate()

  const today = useToday()
  /** Очки всех начатых тем; пересчитываются при смене дня */
  const scores = computed(() => {
    void today.value
    const now = Date.now()
    return Object.fromEntries(Object.entries(entries.value).map(([id, e]) => [id, Math.round(currentScore(e, now))]))
  })
  const scoreOf = (id: string) => scores.value[id] ?? 0
  const isMastered = (id: string) => scoreOf(id) >= MASTERED
  const dueIds = computed(() => {
    void today.value
    const now = Date.now()
    return Object.entries(entries.value)
      .filter(([, e]) => e.due <= now)
      .sort((a, b) => a[1].due - b[1].due)
      .map(([id]) => id)
  })
  const isDue = (id: string) => dueIds.value.includes(id)
  /** Через сколько дней повторение; 0 — уже пора, null — тему не начинали */
  function daysToDue(id: string): number | null {
    void today.value
    const e = entries.value[id]
    return e ? Math.max(0, Math.round((e.due - midnightIn(0, Date.now())) / DAY)) : null
  }

  const set = (id: string, e: MasteryEntry) => (entries.value = { ...entries.value, [id]: e })
  const answer = (id: string, ok: boolean) => set(id, afterAnswer(entries.value[id], ok, Date.now()))
  /** Упустил приём в бою — повторить уже сегодня */
  const miss = (id: string) => set(id, afterMiss(entries.value[id], Date.now()))
  /** Засчитать чтение; true — очки или срок забывания обновились */
  function read(id: string) {
    const before = entries.value[id]
    const after = afterRead(before, Date.now())
    if (after === before) return false
    set(id, after)
    return true
  }

  return { entries, scores, scoreOf, isMastered, dueIds, isDue, daysToDue, answer, miss, read }
})

/** Словами — для подписи рядом с процентами */
export function masteryLabel(score: number) {
  if (!score) return 'Не начато'
  if (score < READ_CAP) return 'Знакомство'
  if (score < 60) return 'Изучаю'
  if (score < MASTERED) return 'Закрепляю'
  return 'Освоено'
}
