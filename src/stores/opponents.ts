import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'

export type DuelResult = 'win' | 'loss' | 'double'

export interface DuelRecord {
  win: number
  loss: number
  double: number
}

/** Счёт боёв с каждым противником (победы считаются со стороны пользователя) */
export const useOpponentsStore = defineStore('opponents', () => {
  const records = useStorage<Record<string, DuelRecord>>('hema-duel-records', {})

  const recordOf = (id: string): DuelRecord => records.value[id] ?? { win: 0, loss: 0, double: 0 }

  function record(id: string, result: DuelResult) {
    const r = recordOf(id)
    records.value = { ...records.value, [id]: { ...r, [result]: r[result] + 1 } }
  }

  return { records, recordOf, record }
})
