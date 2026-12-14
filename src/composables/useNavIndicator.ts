import { nextTick, onMounted, ref, watch, type Ref } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { useRoute } from 'vue-router'

/**
 * Плашка под активным пунктом меню, которая переезжает между пунктами.
 * Активный пункт — первый видимый элемент с классом is-active внутри container.
 */
export function useNavIndicator(container: Ref<HTMLElement | undefined>, extra?: () => unknown) {
  const route = useRoute()
  const box = ref({ left: 0, width: 0, visible: false })
  /** Первое появление — без переезда из левого края */
  const animate = ref(false)

  function measure() {
    const root = container.value
    if (!root) return
    const el = [...root.querySelectorAll<HTMLElement>('.is-active')].find((e) => e.offsetWidth > 0)
    if (!el) {
      box.value = { ...box.value, visible: false }
      return
    }
    if (!box.value.visible) animate.value = false
    box.value = { left: el.offsetLeft, width: el.offsetWidth, visible: true }
    requestAnimationFrame(() => (animate.value = true))
  }

  const update = () => nextTick(measure)
  onMounted(update)
  watch(() => [route.fullPath, extra?.()], update)
  useResizeObserver(container, update)

  return { box, animate }
}
