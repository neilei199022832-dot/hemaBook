import { computed, onScopeDispose, shallowRef, watch, type Ref } from 'vue'

/** Видимые карточки в порядке появления: последняя — та, что появилась позже всех */
const inViewOrder = shallowRef<symbol[]>([])

/**
 * Из всех видимых сейчас карточек истинно только у появившейся последней.
 * Когда она уходит с экрана, очередь возвращается к предыдущей видимой.
 */
export function useLastInView(inView: Ref<boolean>) {
  const id = Symbol()
  const leave = () => {
    if (inViewOrder.value.includes(id)) inViewOrder.value = inViewOrder.value.filter((x) => x !== id)
  }
  watch(inView, (on) => (on ? (inViewOrder.value = [...inViewOrder.value, id]) : leave()), { flush: 'sync' })
  onScopeDispose(leave)
  return computed(() => inViewOrder.value[inViewOrder.value.length - 1] === id)
}
