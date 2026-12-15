import { onBeforeUnmount } from 'vue'

/** Голос и сигналы: команды слышно, когда камера стоит в 3 м */
export function useVoice() {
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  function say(text: string) {
    if (!canSpeak) return
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ru-RU'
    u.rate = 1.05
    const ru = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ru'))
    if (ru) u.voice = ru
    speechSynthesis.cancel()
    speechSynthesis.speak(u)
  }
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
    if (canSpeak) speechSynthesis.cancel()
    void audio?.close()
  })
  return { say, beep }
}
