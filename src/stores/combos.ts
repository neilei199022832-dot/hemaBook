import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'

export interface SavedCombo {
  id: string
  title: string
  startGuard: string
  steps: string[]
  /** Время сохранения, мс */
  savedAt: number
}

/** Пользовательские связки — хранятся в браузере (localStorage) */
export const useCombosStore = defineStore('combos', () => {
  const saved = useStorage<SavedCombo[]>('hema-saved-combos', [])

  const find = (startGuard: string, steps: string[]) =>
    saved.value.find((c) => c.startGuard === startGuard && c.steps.join() === steps.join())

  function save(title: string, startGuard: string, steps: string[]) {
    const existing = find(startGuard, steps)
    if (existing) {
      existing.title = title
      existing.savedAt = Date.now()
      return existing
    }
    const combo: SavedCombo = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      title,
      startGuard,
      steps: [...steps],
      savedAt: Date.now()
    }
    saved.value = [combo, ...saved.value]
    return combo
  }

  function rename(id: string, title: string) {
    const c = saved.value.find((x) => x.id === id)
    if (c && title.trim()) c.title = title.trim()
  }

  function remove(id: string) {
    saved.value = saved.value.filter((c) => c.id !== id)
  }

  return { saved, find, save, rename, remove }
})
