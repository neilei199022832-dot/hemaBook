import type { Directive } from 'vue'

/**
 * v-reveal: элемент мягко появляется, когда впервые попадает на экран.
 * Элементы, показавшиеся одновременно, появляются по очереди (лесенкой).
 * Значение — необязательная задержка в мс перед началом.
 * При «уменьшить движение» в системе ничего не делает.
 */
const STEP = 45
const MAX_STEPS = 8

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let observer: IntersectionObserver | null = null
const extraDelay = new WeakMap<Element, number>()

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      let n = 0
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const el = entry.target as HTMLElement
        observer!.unobserve(el)
        const delay = (extraDelay.get(el) ?? 0) + Math.min(n++, MAX_STEPS) * STEP
        el.style.animationDelay = `${delay}ms`
        el.classList.add('reveal-in')
        // После анимации снимаем классы: иначе fill-mode держит transform и ломает hover-эффекты
        el.addEventListener(
          'animationend',
          () => {
            el.classList.remove('reveal-pending', 'reveal-in')
            el.style.animationDelay = ''
          },
          { once: true }
        )
      }
    },
    { rootMargin: '0px 0px -40px 0px' }
  )
  return observer
}

export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, { value }) {
    if (reduced() || typeof IntersectionObserver === 'undefined') return
    if (value) extraDelay.set(el, value)
    el.classList.add('reveal-pending')
    getObserver().observe(el)
  },
  beforeUnmount(el) {
    observer?.unobserve(el)
  }
}

declare module 'vue' {
  interface ComponentCustomProperties {
    vReveal: typeof vReveal
  }
}
