import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import { useToday, dateOfKey } from '@/composables/useToday'
import { todayKey } from '@/lesson/daily'
import type { DuelResult } from '@/stores/opponents'

export type TrainingKind = 'trainer' | 'camera' | 'duel'

/** Одна тренировка */
export interface Training {
  /** Время окончания, мс; оно же — ключ записи */
  at: number
  kind: TrainingKind
  title: string
  seconds: number
  /** Команды, удары или ходы */
  actions: number
  /** Ошибки; null — их никто не считал (тренажёр не видит, как вы ответили) */
  errors: number | null
  /** Приёмы и стойки, на которых ошиблись */
  missed?: string[]
  result?: DuelResult
}

/** Сколько записей хранить */
const MAX = 500
/** Разборы одного удара подряд — одна тренировка, если между ними не больше стольких минут */
const MERGE_MS = 10 * 60_000

export const useJournalStore = defineStore('journal', () => {
  const entries = useStorage<Training[]>('hema-journal', [])
  const today = useToday()

  /** Записать тренировку. merge — продолжить прошлую запись с тем же названием, если она свежая */
  function add(t: Omit<Training, 'at'>, merge = false): number {
    const at = Date.now()
    const last = entries.value[entries.value.length - 1]
    if (merge && last && last.kind === t.kind && last.title === t.title && at - last.at < MERGE_MS) {
      const joined: Training = {
        ...last,
        at,
        seconds: last.seconds + t.seconds,
        actions: last.actions + t.actions,
        errors: last.errors === null && t.errors === null ? null : (last.errors ?? 0) + (t.errors ?? 0),
        missed: [...new Set([...(last.missed ?? []), ...(t.missed ?? [])])]
      }
      entries.value = [...entries.value.slice(0, -1), joined]
    } else entries.value = [...entries.value, { ...t, seconds: Math.round(t.seconds), at }].slice(-MAX)
    return at
  }
  /** Сколько раз ошиблись — со слов ученика */
  function setErrors(at: number, errors: number) {
    entries.value = entries.value.map((e) => (e.at === at ? { ...e, errors } : e))
  }
  const remove = (at: number) => (entries.value = entries.value.filter((e) => e.at !== at))

  /** Последние n дней, от старого к сегодняшнему */
  const days = (n: number) => {
    const by = new Map<string, Training[]>()
    for (const e of entries.value) {
      const k = todayKey(new Date(e.at))
      by.set(k, [...(by.get(k) ?? []), e])
    }
    return Array.from({ length: n }, (_, i) => {
      const d = dateOfKey(today.value)
      d.setDate(d.getDate() - (n - 1 - i))
      const list = by.get(todayKey(d)) ?? []
      return { date: d, list, minutes: list.reduce((s, e) => s + e.seconds, 0) / 60 }
    })
  }
  const week = computed(() => {
    const list = days(7).flatMap((d) => d.list)
    const counted = list.filter((e) => e.errors !== null)
    const actions = counted.reduce((s, e) => s + e.actions, 0)
    return {
      count: list.length,
      minutes: Math.round(list.reduce((s, e) => s + e.seconds, 0) / 60),
      actions: list.reduce((s, e) => s + e.actions, 0),
      /** Доля ошибок среди действий, где их считали, % */
      errorRate: actions ? Math.round((counted.reduce((s, e) => s + (e.errors ?? 0), 0) / actions) * 100) : null
    }
  })
  /** На чём ошибались чаще всего за последние 30 дней */
  const weakest = computed(() => {
    const n: Record<string, number> = {}
    for (const d of days(30)) for (const e of d.list) for (const id of e.missed ?? []) n[id] = (n[id] ?? 0) + 1
    return Object.entries(n)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, times]) => ({ id, times }))
  })

  return { entries, add, setErrors, remove, days, week, weakest }
})
