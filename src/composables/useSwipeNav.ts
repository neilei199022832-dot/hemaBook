import { onBeforeUnmount, onMounted, type Ref } from 'vue'

/**
 * Горизонтальный свайп по странице: влево — дальше, вправо — назад.
 * Не срабатывает, если палец начал движение на анимации (её крутят и листают шаги),
 * в полосе прокрутки, на ползунке или в поле ввода, а также при вертикальной прокрутке.
 */
const IGNORE = 'canvas, svg:not(.lucide), input, select, textarea, [role="slider"], .overflow-x-auto, .no-swipe'
const MIN_DX = 70
const MAX_MS = 700

export function useSwipeNav(target: Ref<HTMLElement | undefined>, onPrev: () => void, onNext: () => void) {
  let start: { x: number; y: number; t: number } | null = null

  const down = (e: TouchEvent) => {
    const el = e.target as Element | null
    start = e.touches.length === 1 && !el?.closest(IGNORE) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() } : null
  }
  const up = (e: TouchEvent) => {
    if (!start) return
    const p = e.changedTouches[0]
    const dx = p.clientX - start.x
    const dy = p.clientY - start.y
    const quick = Date.now() - start.t < MAX_MS
    start = null
    if (!quick || Math.abs(dx) < MIN_DX || Math.abs(dx) < Math.abs(dy) * 1.6) return
    if (dx < 0) onNext()
    else onPrev()
  }

  onMounted(() => {
    target.value?.addEventListener('touchstart', down, { passive: true })
    target.value?.addEventListener('touchend', up, { passive: true })
  })
  onBeforeUnmount(() => {
    target.value?.removeEventListener('touchstart', down)
    target.value?.removeEventListener('touchend', up)
  })
}

/** Направление перехода для анимации страницы: новая страница въезжает с той стороны, куда листали */
export function markNavDirection(dir: 'next' | 'prev') {
  document.documentElement.dataset.navDir = dir
}
export function clearNavDirection() {
  delete document.documentElement.dataset.navDir
}
