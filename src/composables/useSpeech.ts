import { computed, ref, shallowRef } from 'vue'
import { useStorage } from '@vueuse/core'
import { PRONUNCIATION } from '@/data/pronunciation'
import { playRecorded, stopRecorded } from './recordedVoice'

/**
 * Озвучка. Сначала ищем фразу среди записанных голосов (recordedVoice.ts), а если записи нет
 * или ученик выбрал голос устройства — читает синтез речи браузера. Его качество зависит от голоса, поэтому из установленных
 * выбирается самый живой, а не первый в списке: на Windows первым обычно стоит старый «робот»,
 * хотя рядом есть нейросетевой. Ученик может выбрать голос сам (VoiceSettings.vue).
 *
 * Иностранные названия в тексте берутся в фигурные скобки: «Стойка {Vom Tag}».
 */
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

/** Голос тренажёра: пусто — записанный, DEVICE_VOICE — лучший на устройстве, иначе конкретный голос */
export const DEVICE_VOICE = 'device'
export const voiceUri = useStorage('hema-voice', '')
export const voiceRate = useStorage('hema-voice-rate', 1)

const voices = shallowRef<SpeechSynthesisVoice[]>([])
if (canSpeak) {
  const load = () => (voices.value = speechSynthesis.getVoices())
  load()
  // Список приходит не сразу; в старых Safari нет addEventListener у speechSynthesis
  speechSynthesis.addEventListener?.('voiceschanged', load)
}

// На Android код языка бывает с подчёркиванием: ru_RU
const speaks = (v: SpeechSynthesisVoice, lang: string) => v.lang.toLowerCase().replace('_', '-').split('-')[0] === lang

/** Насколько живо звучит голос — по названию: другого признака браузер не даёт */
function quality(v: SpeechSynthesisVoice): number {
  const n = `${v.name} ${v.voiceURI}`.toLowerCase()
  if (/espeak|compact|eloquence/.test(n)) return 0
  if (/natural|neural|premium|siri/.test(n)) return 4
  if (/enhanced|улучшенн/.test(n)) return 3
  if (/google/.test(n) || !v.localService) return 2
  return 1
}

const usable = (v: SpeechSynthesisVoice) => v.localService || navigator.onLine

function bestVoice(lang: string, localOnly = false) {
  return voices.value
    .filter((v) => speaks(v, lang) && (localOnly ? v.localService : usable(v)))
    .reduce<SpeechSynthesisVoice | undefined>((a, b) => (a && quality(a) >= quality(b) ? a : b), undefined)
}

/** Русские голоса, лучшие сверху */
export const russianVoices = computed(() =>
  voices.value.filter((v) => speaks(v, 'ru')).sort((a, b) => quality(b) - quality(a))
)
/** Есть только старый синтез без нейросети */
export const onlyRobotVoice = computed(
  () => russianVoices.value.length > 0 && russianVoices.value.every((v) => quality(v) < 2)
)

export const voiceLabel = (v: SpeechSynthesisVoice) =>
  v.name.replace(/^Microsoft /, '').replace(/ (Online|Desktop)\b.*$| - Russian.*$/, '') +
  (quality(v) >= 3 ? ' · живой' : '') +
  (v.localService ? '' : ' · нужен интернет')

function russianVoice() {
  const chosen = russianVoices.value.find((v) => v.voiceURI === voiceUri.value)
  return chosen && usable(chosen) ? chosen : bestVoice('ru')
}

interface Piece {
  text: string
  lang: string
  voice?: SpeechSynthesisVoice
}

/** Делит фразу на куски: чужой голос берём, только если он звучит не хуже русского */
function pieces(phrase: string, ru: SpeechSynthesisVoice | undefined): Piece[] {
  const out: Piece[] = []
  const addRu = (text: string) => {
    const last = out[out.length - 1]
    if (last?.lang === 'ru-RU') last.text += text
    else out.push({ text, lang: 'ru-RU', voice: ru })
  }
  for (const part of phrase.split(/(\{[^}]+\})/)) {
    if (!part) continue
    const name = /^\{(.+)\}$/.exec(part)?.[1]
    const p = name ? PRONUNCIATION[name] : undefined
    if (!name || !p) {
      addRu(name ?? part)
      continue
    }
    const native = bestVoice(p.lang)
    if (native && quality(native) >= Math.max(2, ru ? quality(ru) : 0))
      out.push({ text: name.replace(' / ', ', '), lang: native.lang, voice: native })
    else addRu(p.ru)
  }
  // Знаки в начале куска остались от прошлого: некоторые голоса читают их вслух («точка»)
  return out.map((p) => ({ ...p, text: p.text.replace(/^[\s.,:;!?…]+/, '').trim() })).filter((p) => p.text)
}

/** Номер текущей фразы: ошибка прерванной фразы не должна запускать её заново */
let turn = 0
/** Идёт ли сейчас речь */
export const speaking = ref(false)

/** who — персонаж или «trainer»: персонажи всегда говорят своим голосом, выбор голоса касается тренажёра */
export async function speak(phrase: string, who = 'trainer') {
  stopSpeaking()
  const id = turn
  speaking.value = true
  if (who !== 'trainer' || !voiceUri.value || !russianVoices.value.length) {
    const current = () => id === turn
    const done = () => {
      if (current()) speaking.value = false
    }
    if ((await playRecorded(phrase, who, voiceRate.value, current, done)) || !current()) return
  }
  if (!canSpeak) return stopSpeaking()
  speakByDevice(phrase, id)
}

function speakByDevice(phrase: string, id: number) {
  // Без знака в конце синтез обрывает фразу с интонацией перечисления
  const text = /[.!?…]$/.test(phrase.trim()) ? phrase : `${phrase}.`
  play(pieces(text, russianVoice()), () => {
    // Сетевой голос не ответил — повторяем тем, что стоит на устройстве
    const local = bestVoice('ru', true)
    if (id !== turn) return
    if (!local) return stopSpeaking()
    turn++
    speechSynthesis.cancel()
    play([{ text: toRussian(text), lang: 'ru-RU', voice: local }])
  })
}

const toRussian = (text: string) => text.replace(/\{([^}]+)\}/g, (_, n: string) => PRONUNCIATION[n]?.ru ?? n)

function play(list: Piece[], onFail?: () => void) {
  const id = turn
  const done = () => {
    if (id === turn) speaking.value = false
  }
  if (!list.length) return done()
  list.forEach((p, i) => {
    const last = i === list.length - 1
    const u = new SpeechSynthesisUtterance(p.text)
    u.lang = p.lang
    if (p.voice) u.voice = p.voice
    u.rate = voiceRate.value
    if (last) u.onend = done
    u.onerror = (e) => {
      const stopped = e.error === 'interrupted' || e.error === 'canceled'
      if (onFail && p.voice?.localService === false && !stopped) onFail()
      else if (last) done()
    }
    speechSynthesis.speak(u)
  })
}

export function stopSpeaking() {
  turn++
  speaking.value = false
  stopRecorded()
  if (canSpeak) speechSynthesis.cancel()
}
