import { defineStore } from 'pinia'
import { computed } from 'vue'
import { StorageSerializers, useStorage } from '@vueuse/core'
import { OPPONENTS, type Opponent } from '@/simulator/opponents'
import type { DuelResult } from '@/stores/opponents'

/** До скольких попаданий идёт бой */
export const TARGET = 3
/** Столько обоюдных попаданий — и бой проигран: в бою острым мечом это смерть обоих */
export const MAX_DOUBLES = 3

export interface Match {
  id: string
  me: number
  opp: number
  doubles: number
}

/** Порядок лестницы: от слабого к мастеру */
export const LADDER: Opponent[] = [...OPPONENTS].sort((a, b) => a.level - b.level)

export const matchOutcome = (m: Match): 'win' | 'loss' | null =>
  m.me >= TARGET ? 'win' : m.opp >= TARGET || m.doubles >= MAX_DOUBLES ? 'loss' : null

/** Турнирная лестница: следующий противник открывается после победы над предыдущим */
export const useLadderStore = defineStore('ladder', () => {
  /** id → счёт победного боя */
  const beaten = useStorage<Record<string, { me: number; opp: number }>>('hema-ladder', {})
  /** Незаконченный бой: его можно продолжить после перезагрузки */
  const match = useStorage<Match | null>('hema-ladder-match', null, undefined, { serializer: StorageSerializers.object })

  const isBeaten = (id: string) => !!beaten.value[id]
  const isOpen = (id: string) => {
    const i = LADDER.findIndex((o) => o.id === id)
    return i === 0 || (i > 0 && isBeaten(LADDER[i - 1].id)) || isBeaten(id)
  }
  const current = computed(() => LADDER.find((o) => !isBeaten(o.id)) ?? null)
  const done = computed(() => LADDER.filter((o) => isBeaten(o.id)).length)

  /** Продолжить бой с этим противником или начать новый */
  function open(id: string) {
    if (match.value?.id !== id || matchOutcome(match.value)) match.value = { id, me: 0, opp: 0, doubles: 0 }
  }
  const restart = (id: string) => (match.value = { id, me: 0, opp: 0, doubles: 0 })

  function record(result: DuelResult) {
    const m = match.value
    if (!m || matchOutcome(m)) return
    const next = {
      ...m,
      me: m.me + (result === 'win' ? 1 : 0),
      opp: m.opp + (result === 'loss' ? 1 : 0),
      doubles: m.doubles + (result === 'double' ? 1 : 0)
    }
    match.value = next
    const best = beaten.value[m.id]
    if (matchOutcome(next) === 'win' && (!best || next.opp < best.opp))
      beaten.value = { ...beaten.value, [m.id]: { me: next.me, opp: next.opp } }
  }

  return { beaten, match, isBeaten, isOpen, current, done, open, restart, record }
})
