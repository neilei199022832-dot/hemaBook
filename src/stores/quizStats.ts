import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import { useMasteryStore } from '@/stores/mastery'

/** Один пройденный тест */
export interface QuizRun {
  /** Время окончания, мс */
  at: number
  right: number
  total: number
  /** Школа, выбранная во время теста (null — все школы) */
  tradition: string | null
}

/** Счёт ответов */
export interface Tally {
  right: number
  total: number
  /** Время последнего ответа, мс */
  last: number
}

/** Счёт по стойке или приёму внутри вида заданий */
export interface TermScore extends Tally {
  id: string
  /** Доля верных ответов, 0…1 */
  rate: number
}

/** Счёт по виду заданий с разбивкой по стойкам и приёмам */
export interface KindScore extends Tally {
  kind: string
  rate: number
  terms: TermScore[]
}

/** Сколько тестов держать в истории */
const MAX_RUNS = 200

const rateOf = (t: Tally) => (t.total ? t.right / t.total : 0)

/** Статистика самопроверки — хранится в браузере (localStorage) */
export const useQuizStatsStore = defineStore('quizStats', () => {
  const mastery = useMasteryStore()
  const runs = useStorage<QuizRun[]>('hema-quiz-runs', [])
  /** Вид заданий → стойка или приём → счёт */
  const kinds = useStorage<Record<string, Record<string, Tally>>>('hema-quiz-kinds', {})
  /** Сколько вопросов в тесте */
  const count = useStorage<number>('hema-quiz-count', 10)

  // Прежний формат хранил счёт только по терминам, без вида заданий — он больше не нужен
  try {
    localStorage.removeItem('hema-quiz-topics')
  } catch {
    /* хранилище недоступно */
  }

  /** Ответ на задание вида kind о стойке или приёме id: в статистику и в очки изучения */
  function record(kind: string, id: string, ok: boolean) {
    mastery.answer(id, ok)
    const byTerm = kinds.value[kind] ?? {}
    const t = byTerm[id] ?? { right: 0, total: 0, last: 0 }
    kinds.value = {
      ...kinds.value,
      [kind]: { ...byTerm, [id]: { right: t.right + (ok ? 1 : 0), total: t.total + 1, last: Date.now() } }
    }
  }

  function finishRun(right: number, total: number, tradition: string | null) {
    if (!total) return
    runs.value = [...runs.value, { at: Date.now(), right, total, tradition }].slice(-MAX_RUNS)
  }

  function reset() {
    runs.value = []
    kinds.value = {}
  }

  const scores = computed<KindScore[]>(() =>
    Object.entries(kinds.value).map(([kind, byTerm]) => {
      const terms = Object.entries(byTerm).map(([id, s]) => ({ id, ...s, rate: rateOf(s) }))
      const sum = terms.reduce(
        (a, t) => ({ right: a.right + t.right, total: a.total + t.total, last: Math.max(a.last, t.last) }),
        { right: 0, total: 0, last: 0 }
      )
      return { kind, ...sum, rate: rateOf(sum), terms }
    })
  )

  return { runs, kinds, count, scores, record, finishRun, reset }
})
