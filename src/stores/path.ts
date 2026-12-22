import { defineStore } from 'pinia'
import { computed } from 'vue'
import { StorageSerializers, useStorage } from '@vueuse/core'
import { buildExam, type LessonQuestion } from '@/lesson/daily'
import { EXAM_BOUTS, EXAM_PASS, EXAM_QUESTIONS, RANKS, START_TITLE } from '@/path/ranks'
import { useHemaStore } from '@/stores/hema'
import type { HemaTerm } from '@/models/hema'
import { useQuizStatsStore } from '@/stores/quizStats'
import type { DuelResult } from '@/stores/opponents'

export interface Exam {
  /** Номер ступени в RANKS, на которую сдают */
  rank: number
  questions: LessonQuestion[]
  answers: string[][]
  /** Исходы схваток с экзаменатором */
  bouts: DuelResult[]
  /** Проверка знаний окончена, ученик перешёл дальше кнопкой */
  fight: boolean
}

const isRight = (q: LessonQuestion, given?: string[]) =>
  !!given && given.length === q.correct.length && given.every((id) => q.correct.includes(id))

/** Прогресс: сколько ступеней пройдено и текущий экзамен */
export const usePathStore = defineStore('path', () => {
  const hema = useHemaStore()
  const quiz = useQuizStatsStore()

  /** Время сдачи каждой ступени по порядку, мс */
  const passed = useStorage<number[]>('hema-path', [])
  /** Незаконченный экзамен переживает перезагрузку: вопросы нельзя сменить, обновив страницу */
  const exam = useStorage<Exam | null>('hema-exam', null, undefined, { serializer: StorageSerializers.object })

  const rank = computed(() => Math.min(passed.value.length, RANKS.length))
  const title = computed(() => (rank.value ? RANKS[rank.value - 1].title : START_TITLE))
  const next = computed(() => RANKS[rank.value] ?? null)

  /** Экзамен на следующую ступень; начатый — продолжается */
  function startExam() {
    if (!next.value) return
    if (exam.value?.rank === rank.value && phase.value !== 'failed') return
    // Мастера спрашивают и о пройденном: половина вопросов — по прежним ступеням
    const last = rank.value === RANKS.length - 1
    const before = last ? RANKS.slice(0, -1).flatMap((r) => r.terms) : []
    // Путь идёт по немецкой традиции (Лихтенауэр и Мейер) — и варианты ответов из неё, что бы ни было выбрано в шапке
    const own = <T extends HemaTerm>(list: T[]) => list.filter((t) => t.tradition.includes('lichtenauer') || t.tradition.includes('meyer'))
    const model = { guards: own(hema.allGuards), techniques: own(hema.allTechniques), getTerm: hema.getTerm }
    const known = RANKS.slice(0, rank.value + 1).flatMap((r) => r.terms)
    exam.value = {
      rank: rank.value,
      questions: last
        ? [...buildExam(model, before, EXAM_QUESTIONS / 2, known), ...buildExam(model, next.value.terms, EXAM_QUESTIONS / 2, known)]
        : buildExam(model, next.value.terms, EXAM_QUESTIONS, known),
      answers: [],
      bouts: [],
      fight: false
    }
  }
  const cancel = () => (exam.value = null)

  const right = computed(() => exam.value?.questions.filter((q, i) => isRight(q, exam.value!.answers[i])).length ?? 0)
  const allAnswered = computed(() => !!exam.value && exam.value.answers.length >= exam.value.questions.length)
  /** Вопросов может набраться меньше десяти — порог той же доли */
  const need = computed(() => Math.ceil(((exam.value?.questions.length ?? EXAM_QUESTIONS) * EXAM_PASS) / EXAM_QUESTIONS))
  const phase = computed<'questions' | 'fight' | 'passed' | 'failed' | null>(() => {
    const e = exam.value
    if (!e) return null
    if (e.bouts.includes('win')) return 'passed'
    if (!e.fight) return 'questions'
    if (right.value < need.value) return 'failed'
    return e.bouts.length >= EXAM_BOUTS ? 'failed' : 'fight'
  })

  function answer(ids: string[], ok: boolean) {
    const e = exam.value
    if (!e || allAnswered.value) return
    const q = e.questions[e.answers.length]
    exam.value = { ...e, answers: [...e.answers, ids] }
    // Ответы экзамена — в общую статистику: ошибки попадут в повторение
    quiz.record(q.kind, q.subject, ok)
  }
  function toFight() {
    if (exam.value && allAnswered.value) exam.value = { ...exam.value, fight: true }
  }
  function bout(result: DuelResult) {
    const e = exam.value
    if (!e || phase.value !== 'fight') return
    exam.value = { ...e, bouts: [...e.bouts, result] }
    if (result === 'win' && e.rank === passed.value.length) passed.value = [...passed.value, Date.now()]
  }

  return { passed, exam, rank, title, next, startExam, cancel, right, need, allAnswered, phase, answer, toFight, bout }
})
