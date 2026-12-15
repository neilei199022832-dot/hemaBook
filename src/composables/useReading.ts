import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useMasteryStore } from '@/stores/mastery'

/** Сколько секунд статья должна быть открыта на экране, чтобы засчитать чтение */
const READ_SECONDS = 20

/** Засчитывает чтение статьи: считаются только секунды, когда вкладка видна */
export function useReading(id: () => string) {
  const mastery = useMasteryStore()
  const credited = ref(false)
  let seconds = 0
  let timer = 0

  watch(id, () => {
    seconds = 0
    credited.value = false
  })
  onMounted(() => {
    timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || seconds >= READ_SECONDS) return
      if (++seconds === READ_SECONDS) credited.value = mastery.read(id())
    }, 1000)
  })
  onBeforeUnmount(() => window.clearInterval(timer))
  return { credited }
}
