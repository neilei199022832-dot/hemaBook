import { defineStore } from 'pinia'
import { computed, watch } from 'vue'
import { StorageSerializers, useStorage } from '@vueuse/core'
import { useHemaStore } from '@/stores/hema'
import { useQuizStatsStore } from '@/stores/quizStats'
import { useMasteryStore } from '@/stores/mastery'
import { useToday, dateOfKey } from '@/composables/useToday'
import type { DuelResult } from '@/stores/opponents'
import { buildLesson, LESSON_VERSION, todayKey, type DailyLesson, type LearnerModel } from '@/lesson/daily'

/** Шаги урока: стойка → атаки → противодействие → биомеханика → самопроверка → поединок → итог */
export const LESSON_STEPS = ['guard', 'attacks', 'counter', 'theory', 'check', 'duel', 'done'] as const
export type LessonStep = (typeof LESSON_STEPS)[number]

interface LessonProgress {
  date: string
  step: number
  /** Ответы: «theory:0» / «check:3» → выбранные варианты */
  answers: Record<string, string[]>
  /** Исход поединка дня; null — бой пропущен */
  duel?: DuelResult | null
}

/** Сколько дней помнить темы уроков (для разнообразия и повторения) */
const RECENT_DAYS = 14

const dayDiff = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86_400_000)

export const useLessonStore = defineStore('lesson', () => {
  const hema = useHemaStore()
  const quiz = useQuizStatsStore()
  const mastery = useMasteryStore()
  /** Сегодня по местному времени; меняется в полночь без перезагрузки */
  const today = useToday()

  /**
   * Урок на сегодня — свой для каждой школы (фильтр в шапке): строится один раз в день и не меняется до полуночи.
   * Ключ — школа ('all', если показаны все). Серия общая: день засчитывается за урок любой школы.
   */
  const lessons = useStorage<Record<string, DailyLesson>>('hema-lessons', {}, undefined, {
    serializer: StorageSerializers.object
  })
  const progresses = useStorage<Record<string, LessonProgress>>('hema-lesson-progresses', {}, undefined, {
    serializer: StorageSerializers.object
  })
  // Уроки прежнего формата (один на всех) больше не нужны
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('hema-lesson')
    localStorage.removeItem('hema-lesson-progress')
  }
  const school = computed(() => hema.tradition ?? 'all')
  const lesson = computed<DailyLesson | null>(() => {
    const l = lessons.value[school.value]
    return l?.date === today.value ? l : null
  })
  const progress = computed<LessonProgress | null>(() => {
    const p = progresses.value[school.value]
    return p && p.date === lesson.value?.date ? p : null
  })
  function setProgress(p: LessonProgress | null) {
    const next = { ...progresses.value }
    if (p) next[school.value] = p
    else delete next[school.value]
    progresses.value = next
  }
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
      score: mastery.scoreOf,
      due: mastery.isDue,
      answers,
      recent: recent.value
    }
  }

  /** Урок на сегодня есть — или строим его (раз в сутки) */
  function ensureToday() {
    const day = today.value
    // Урок прежней версии генератора, где «Противодействие» ещё впереди, собираем заново
    const outdated = lesson.value && lesson.value.v !== LESSON_VERSION && step.value <= LESSON_STEPS.indexOf('counter')
    if (lesson.value && !outdated) return lesson.value
    // Вчерашние уроки других школ не храним
    const fresh = Object.fromEntries(Object.entries(lessons.value).filter(([, l]) => l.date === day))
    const built = buildLesson(learnerModel(), day, school.value === 'all' ? '' : school.value)
    lessons.value = built ? { ...fresh, [school.value]: built } : fresh
    progresses.value = Object.fromEntries(Object.entries(progresses.value).filter(([, p]) => p.date === day))
    setProgress(built ? { date: day, step: 0, answers: {} } : null)
    if (built) {
      const ids = [built.guard, ...built.attacks, built.counter?.attack, built.counter?.guard].filter(Boolean) as string[]
      const kept = Object.fromEntries(Object.entries(recent.value).filter(([d]) => dayDiff(day, d) < RECENT_DAYS))
      recent.value = { ...kept, [day]: [...new Set([...(kept[day] ?? []), ...ids])] }
    }
    return built
  }
  // Сменили школу в шапке — сразу урок этой школы
  watch(school, () => ensureToday())
  // Наступила полночь — новый урок (если страница урока или главная открыты)
  watch(today, () => ensureToday())

  const step = computed(() => (progress.value?.date === lesson.value?.date ? (progress.value?.step ?? 0) : 0))
  /** Сегодня пройден урок хоть одной школы — для серии */
  const doneToday = computed(() => doneDays.value.includes(today.value))
  /** Пройден именно этот урок (выбранной школы) */
  const lessonDone = computed(() => step.value >= LESSON_STEPS.indexOf('done'))
  const scoreKey = (date: string) => (school.value === 'all' ? date : `${date}:${school.value}`)
  const todayScore = computed(() => (lesson.value ? scores.value[scoreKey(lesson.value.date)] : undefined))

  function setStep(n: number) {
    if (!progress.value) return
    setProgress({ ...progress.value, step: Math.max(progress.value.step, n) })
  }
  /** Вернуться к уже пройденному шагу можно, но прогресс не откатывается */
  const view = (n: number) => progress.value && n <= progress.value.step

  function answer(key: string, ids: string[], kind: string, subject: string, ok: boolean) {
    if (!progress.value || progress.value.answers[key]) return
    setProgress({ ...progress.value, answers: { ...progress.value.answers, [key]: ids } })
    // Общая статистика с самопроверкой: по ней строятся следующие уроки
    quiz.record(kind, subject, ok)
  }

  function finish(right: number, total: number) {
    const day = today.value
    if (!doneDays.value.includes(day)) doneDays.value = [...doneDays.value, day].slice(-400)
    scores.value = { ...scores.value, [scoreKey(day)]: { right, total } }
    // Серия засчитана; дальше — поединок дня
    setStep(LESSON_STEPS.indexOf('duel'))
  }

  /** Поединок дня окончен (или пропущен) — к итогу */
  function finishDuel(result: DuelResult | null) {
    if (!progress.value) return
    // Повторные бои не затирают первый исход
    const duel = progress.value.duel ?? result
    setProgress({ ...progress.value, duel, step: Math.max(progress.value.step, LESSON_STEPS.indexOf('done')) })
  }
  const duelResult = computed(() => progress.value?.duel)

  /** Серия: дни подряд по сегодня (или по вчера, если сегодня урок ещё впереди) */
  const streak = computed(() => {
    const set = new Set(doneDays.value)
    const d = dateOfKey(today.value)
    if (!set.has(today.value)) d.setDate(d.getDate() - 1)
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
      const d = dateOfKey(today.value)
      d.setDate(d.getDate() - (6 - i))
      const key = todayKey(d)
      return { key, day: d.toLocaleDateString('ru-RU', { weekday: 'short' }), done: set.has(key), today: i === 6 }
    })
  })

  return {
    lesson,
    progress,
    school,
    lessonDone,
    todayScore,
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
    finish,
    finishDuel,
    duelResult
  }
})
