import { ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { P, type Lm } from './analyze'

const GESTURE_MS = 900

function handRaised(img: Lm[]): boolean {
  const ok = (i: number) => (img[i]?.visibility ?? 0) > 0.5
  if (![P.nose, P.lWrist, P.rWrist, P.lShoulder, P.rShoulder].every(ok)) return false
  const up = (w: number) => img[w].y < img[P.nose].y - 0.03
  const down = (w: number, sh: number) => img[w].y > img[sh].y
  return (
    (up(P.lWrist) && down(P.rWrist, P.rShoulder)) || (up(P.rWrist) && down(P.lWrist, P.lShoulder))
  )
}

/** Запуск жестом: одна рука над головой, другая ниже плеч, держать секунду */
export function useGesture(wanted: () => boolean, onGesture: () => void) {
  const gestureOn = useStorage('hema-camera-gesture', true)
  const gestureProgress = ref(0)
  let gestureSince = 0
  /** После срабатывания жест снова работает, только когда рука опустится */
  let gestureArmed = true
  function resetGesture() {
    gestureSince = 0
    gestureProgress.value = 0
  }

  function trackGesture(img: Lm[], now: number) {
    const raised = handRaised(img)
    if (!raised) gestureArmed = true
    if (!wanted() || !raised || !gestureArmed) return resetGesture()
    gestureSince ||= now
    gestureProgress.value = Math.min(1, (now - gestureSince) / GESTURE_MS)
    if (gestureProgress.value >= 1) {
      resetGesture()
      gestureArmed = false
      onGesture()
    }
  }

  return { gestureOn, gestureProgress, resetGesture, trackGesture }
}
