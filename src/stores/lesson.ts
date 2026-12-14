import { defineStore } from 'pinia'
import { computed } from 'vue'
import { StorageSerializers, useStorage } from '@vueuse/core'
import { useHemaStore } from '@/stores/hema'
import { useQuizStatsStore } from '@/stores/quizStats'
import { buildLesson, todayKey, type DailyLesson, type LearnerModel } from '@/lesson/daily'

/** Шаги урока: стойка → атаки → противодействие → биомеханика → самопроверка → итог */
export const LESSON_STEPS = ['guard', 'attacks', 'counter', 'theory', 'check', 'done'] as const
export type LessonStep = (typeof LESSON_STEPS)[number]

interface LessonProgress {
  date: string
  step: number
  /** Ответы: «theory:0» / «check:3» → выбранные варианты */
  answers: Record<string, string[]>
}

/** Сколько дней помнить темы уроков (для разнообразия и повторения) */
const RECENT_DAYS = 14

const dayDiff = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000)

export const useLessonStore = defineStore('lesson', () => {
  const hema = useHemaStore()
  const quiz = useQuizStatsStore()

  /** Урок на сегодня: строится один раз в день и не меняется до полуночи */
  // При значении по умолчанию null тип не угадывается — сериализатор указываем явно
  const lesson = useStorage<DailyLesson | null>('hema-lesson', null, undefined, { serializer: StorageSerializers.object })
  const progress = useStorage<LessonProgress | null>('hema-lesson-progress', null, undefined, {
    serializer: StorageSerializers.object
  })
  /** Дни, когда урок пройден до конца */
  const doneDays = useStorage<string[]>('hema-lesson-days', [])
  /** Дата → темы урока; по ним уроки не повторяются и строится повторение */
  const recent = useStorage<Record<string, string[]>>('hema-lesson-recent', {})
  /** Результат самопроверки по дням: верно / всего */
  const scores = useStorage<Record<string, { right: number; total: number }>>('hema-lesson-scores', {})

  function learnerModel(): LearnerModel {
    const answers = new Map<string, { total: number; wrong: number; last: number }>()
    for (const byTerm of Object.values(quiz.kinds)) {
      for (const [id, t] of Object.entries(byTerm)) {
        const a = answers.get(id) ?? { total: 0, wrong: 0, last: 0 }
        answers.set(id, { total: a.total + t.total, wrong: a.wrong + (t.total - t.right), last: Math.max(a.last, t.last) })
      }
    }
    return {
      guards: hema.visibleGuards,
      techniques: hema.visibleTechniques,
      getTerm: hema.getTerm,
      learned: new Set(hema.learned),
      answers,
      recent: recent.value
    }
  }

  /** Урок на сегодня есть — или строим его (раз в сутки) */
  function ensureToday() {
    const today = todayKey()
    if (lesson.value?.date === today) return lesson.value
    const built = buildLesson(learnerModel(), today)
    lesson.value = built
    progress.value = built ? { date: today, step: 0, answers: {} } : null
    if (built) {
      const ids = [built.guard, ...built.attacks, built.counter?.attack, built.counter?.guard].filter(Boolean) as string[]
      const kept = Object.fromEntries(Object.entries(recent.value).filter(([d]) => dayDiff(today, d) < RECENT_DAYS))
      recent.value = { ...kept, [today]: ids }
    }
    return built
  }

  const step = computed(() => (progress.value?.date === lesson.value?.date ? (progress.value?.step ?? 0) : 0))
  const doneToday = computed(() => doneDays.value.includes(todayKey()))

  function setStep(n: number) {
    if (!progress.value) return
    progress.value = { ...progress.value, step: Math.max(progress.value.step, n) }
  }
  /** Вернуться к уже пройденному шагу можно, но прогресс не откатывается */
  const view = (n: number) => progress.value && n <= progress.value.step

  function answer(key: string, ids: string[], kind: string, subject: string, ok: boolean) {
    if (!progress.value || progress.value.answers[key]) return
    progress.value = { ...progress.value, answers: { ...progress.value.answers, [key]: ids } }
    // Общая статистика с самопроверкой: по ней строятся следующие уроки
    quiz.record(kind, subject, ok)
  }

  function finish(right: number, total: number) {
    const today = todayKey()
    if (!doneDays.value.includes(today)) doneDays.value = [...doneDays.value, today].slice(-400)
    scores.value = { ...scores.value, [today]: { right, total } }
    setStep(LESSON_STEPS.indexOf('done'))
  }

  /** Серия: дни подряд по сегодня (или по вчера, если сегодня урок ещё впереди) */
  const streak = computed(() => {
    const set = new Set(doneDays.value)
    const today = todayKey()
    const d = new Date()
    if (!set.has(today)) d.setDate(d.getDate() - 1)
    let n = 0
    while (set.has(todayKey(d))) {
      n++
      d.setDate(d.getDate() - 1)
    }
    return n
  })
  const bestStreak = computed(() => {
    const days = [...doneDays.value].sort()
    let best = 0
    let run = 0
    days.forEach((d, i) => {
      run = i && dayDiff(d, days[i - 1]) === 1 ? run + 1 : 1
      best = Math.max(best, run)
    })
    return best
  })
  /** Последние 7 дней для календарика серии: от старого к сегодняшнему */
  const week = computed(() => {
    const set = new Set(doneDays.value)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      const key = todayKey(d)
      return { key, day: d.toLocaleDateString('ru-RU', { weekday: 'short' }), done: set.has(key), today: i === 6 }
    })
  })

  return {
    lesson,
    progress,
    doneDays,
    scores,
    step,
    doneToday,
    streak,
    bestStreak,
    week,
    ensureToday,
    setStep,
    view,
    answer,
    finish
  }
})
