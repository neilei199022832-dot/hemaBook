import { ref, shallowRef } from 'vue'
import {
  analyzeStrike,
  type Check,
  type PoseFrame,
  type Status,
  type StrikeAnalysis
} from './analyze'
import type { Blade } from './blade'
import { STRIKE_KIND, STRIKE_KIND_LABEL } from './classify'
import { MoveTracker, type TimedStrike } from './tracker'

const REC_MS = 3500

export const PHRASE: Partial<Record<Check['id'], Partial<Record<Status, string>>>> = {
  type: { bad: 'Не тот удар' },
  elbows: { good: 'Руки прямые', warn: 'Дотяните руки', bad: 'Локти согнуты' },
  step: { warn: 'Без шага' },
  timing: { warn: 'Шаг не вместе с ударом' },
  lean: { warn: 'Наклон великоват', bad: 'Сильный наклон' }
}

/** Удар в записи: нужного вида, а если такого нет — самый быстрый */
function findStrike(
  rec: { frame: PoseFrame; blade: Blade | null }[],
  id: string
): TimedStrike | null {
  const tracker = new MoveTracker()
  const found = rec
    .flatMap((r) => tracker.push(r.frame, r.blade))
    .sort((a, b) => b.move.peak - a.move.peak)
  return found.find((s) => s.fits.some((k) => STRIKE_KIND[id]?.includes(k))) ?? found[0] ?? null
}

/** Проверка, тот ли это удар: укол вместо удара сверху — ошибка */
function typeCheck(s: TimedStrike | null, id: string): Check | null {
  const accept = STRIKE_KIND[id]
  if (!accept || !s) return null
  const want = STRIKE_KIND_LABEL[accept[0]]
  const ok = s.fits.some((k) => accept.includes(k))
  return {
    id: 'type',
    title: 'Вид удара',
    value: ok ? want : STRIKE_KIND_LABEL[s.kind],
    status: ok ? 'good' : 'bad',
    text: ok
      ? `Это ${want}, как и нужно.`
      : `Это похоже на ${STRIKE_KIND_LABEL[s.kind]}, а нужен ${want}. Остальные проверки — для того, что вы сделали.`
  }
}

interface Options {
  isOn: () => boolean
  /** Какой удар проверяем */
  strikeId: () => string
  say: (text: string) => void
  beep: (freq: number, ms: number) => void
}

/** Разбор одного удара: отсчёт, запись 3,5 с и проверки */
export function useStrikeRecording({ isOn, strikeId, say, beep }: Options) {
  const countdown = ref(0)
  const recording = ref(false)
  let rec: { frame: PoseFrame; blade: Blade | null }[] = []
  let recStart = 0
  const result = shallowRef<StrikeAnalysis | null>(null)
  const recorded = shallowRef<PoseFrame[]>([])
  const showVerdict = ref(false)

  async function record() {
    if (!isOn() || recording.value || countdown.value) return
    showVerdict.value = false
    for (let n = 3; n > 0; n--) {
      countdown.value = n
      beep(660, 120)
      await new Promise((r) => setTimeout(r, 1000))
      if (!isOn()) return (countdown.value = 0)
    }
    countdown.value = 0
    beep(990, 250)
    rec = []
    recStart = performance.now()
    recording.value = true
  }

  /** Кадр с камеры: копим, пока идёт запись */
  function recordFrame(frame: PoseFrame, blade: Blade | null, now: number) {
    if (!recording.value) return
    rec.push({ frame, blade })
    if (now - recStart >= REC_MS) finishRecording()
  }
  function cancelRecording() {
    recording.value = false
    countdown.value = 0
  }

  function finishRecording() {
    recording.value = false
    beep(520, 200)
    const t0 = rec[0]?.frame.t ?? 0
    const shifted = rec.map((r) => ({ ...r, frame: { ...r.frame, t: r.frame.t - t0 } }))
    recorded.value = shifted.map((r) => r.frame)
    const strike = findStrike(shifted, strikeId())
    const r = analyzeStrike(recorded.value, strike)
    const type = r.found ? typeCheck(strike, strikeId()) : null
    result.value = type ? { ...r, checks: [type, ...r.checks] } : r
    showVerdict.value = true
    speakResult(result.value)
  }

  function speakResult(r: StrikeAnalysis) {
    if (!r.found) return say('Удар не найден')
    const parts = r.checks.map((c) => PHRASE[c.id]?.[c.status]).filter(Boolean)
    say(parts.length ? parts.join('. ') : 'Хорошо')
  }

  return {
    countdown,
    recording,
    result,
    recorded,
    showVerdict,
    record,
    recordFrame,
    cancelRecording
  }
}
