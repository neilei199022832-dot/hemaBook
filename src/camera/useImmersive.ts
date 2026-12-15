import { computed, ref } from 'vue'
import { onKeyStroke, useFullscreen } from '@vueuse/core'

/** Полноэкранный режим: камера стоит в 3 м, всё должно читаться издалека */
export function useImmersive() {
  const stage = ref<HTMLElement>()
  const { isFullscreen, isSupported: fullscreenSupported, enter, exit } = useFullscreen(stage)
  /** iPhone не умеет полноэкранный режим для элементов — тогда растягиваем слой поверх страницы */
  const fallbackFull = ref(false)
  const immersive = computed(() => isFullscreen.value || fallbackFull.value)
  async function setImmersive(on: boolean) {
    if (fullscreenSupported.value) {
      try {
        if (on) await enter()
        else await exit()
        return
      } catch {
        /* браузер отказал — используем слой */
      }
    }
    fallbackFull.value = on
  }
  onKeyStroke('Escape', () => fallbackFull.value && setImmersive(false))

  return { stage, isFullscreen, fallbackFull, immersive, setImmersive }
}
