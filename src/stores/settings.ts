import { defineStore } from 'pinia'
import { computed } from 'vue'
import { useStorage } from '@vueuse/core'

/** fast — SVG-иллюстрации, detailed — 3D на Three.js */
export type RenderMode = 'fast' | 'detailed'

export const useSettingsStore = defineStore('settings', () => {
  const renderMode = useStorage<RenderMode>('render-mode', 'fast')
  const detailed = computed(() => renderMode.value === 'detailed')

  const toggleRenderMode = () => {
    renderMode.value = detailed.value ? 'fast' : 'detailed'
  }

  /** Экспериментальная модель рыцаря из Blender вместо рыцаря из примитивов (только в 3D) */
  const experimentalModel = useStorage<boolean>('experimental-model', false)

  return { renderMode, detailed, toggleRenderMode, experimentalModel }
})
