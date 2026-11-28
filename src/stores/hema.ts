import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { guards } from '@/data/guards'
import { techniques } from '@/data/techniques'
import type { Guard, HemaTerm, Technique, TechniqueKind, Tradition } from '@/models/hema'

export const useHemaStore = defineStore('hema', () => {
  // State
  const allGuards = ref<Guard[]>(guards)
  const allTechniques = ref<Technique[]>(techniques)
  /** Выбранная традиция: null — показывать все */
  const tradition = useStorage<Tradition | null>('hema-tradition', null)
  /** Изученные термины (id) — прогресс ученика */
  const learned = useStorage<string[]>('hema-learned', [])

  // Getters
  const termsById = computed(() => {
    const map = new Map<string, HemaTerm>()
    allGuards.value.forEach((g) => map.set(g.id, g))
    allTechniques.value.forEach((t) => map.set(t.id, t))
    return map
  })

  const byTradition = <T extends HemaTerm>(list: T[]) =>
    tradition.value ? list.filter((item) => item.tradition.includes(tradition.value!)) : list

  const visibleGuards = computed(() => byTradition(allGuards.value))
  const visibleTechniques = computed(() => byTradition(allTechniques.value))

  const getTerm = (id: string) => termsById.value.get(id)
  const getGuard = (id: string) => allGuards.value.find((g) => g.id === id)
  const getTechnique = (id: string) => allTechniques.value.find((t) => t.id === id)

  const techniquesByKind = (kind: TechniqueKind) =>
    visibleTechniques.value.filter((t) => t.kind === kind)

  /** Что работает против данного термина (обратная связь к counters) */
  const getCounteredBy = (id: string) =>
    allTechniques.value.filter((t) => t.counters.includes(id))

  // Actions
  const isLearned = (id: string) => learned.value.includes(id)
  const toggleLearned = (id: string) => {
    learned.value = isLearned(id) ? learned.value.filter((x) => x !== id) : [...learned.value, id]
  }

  return {
    allGuards,
    allTechniques,
    tradition,
    learned,
    visibleGuards,
    visibleTechniques,
    getTerm,
    getGuard,
    getTechnique,
    techniquesByKind,
    getCounteredBy,
    isLearned,
    toggleLearned
  }
})
