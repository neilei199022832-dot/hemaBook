import { onBeforeUnmount } from 'vue'
import { preloadVoice } from '@/composables/recordedVoice'
import { speak, stopSpeaking } from '@/composables/useSpeech'

/** Голос и сигналы: команды слышно, когда камера стоит в 3 м */
export function useVoice() {
  preloadVoice('trainer')
  let audio: AudioContext | null = null
  function beep(freq: number, ms: number) {
    try {
      audio ??= new AudioContext()
      const o = audio.createOscillator()
      const g = audio.createGain()
      o.frequency.value = freq
      g.gain.setValueAtTime(0.2, audio.currentTime)
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + ms / 1000)
      o.connect(g).connect(audio.destination)
      o.start()
      o.stop(audio.currentTime + ms / 1000)
    } catch {
      /* без звука */
    }
  }

  onBeforeUnmount(() => {
    stopSpeaking()
    void audio?.close()
  })
  return { say: speak, beep }
}
