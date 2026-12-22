import { computed, onBeforeUnmount, ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { GUARD_INFO, STRIKE_KIND_LABEL, type StrikeKind } from './classify'
import { DRILL_ALL, HOLD_MS, spokenGuard, WRONG_MS, type DrillItem } from './drill'
import { stanceFits, stanceWrong, type GuardRead } from './recognize'
import type { TimedStrike } from './tracker'

export interface DrillResult {
  item: DrillItem
  ok: boolean
  tries: number
}

export interface DrillState {
  phase: 'idle' | 'announce' | 'wait' | 'success' | 'fail' | 'done'
  queue: DrillItem[]
  index: number
  tries: number
  message: string
  results: DrillResult[]
}

/** Перемешивание Фишера — Йетса */
function shuffled<T>(xs: T[]): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Очередь упражнений «колодами»: каждое выбранное упражнение встречается по разу,
 * потом колода перемешивается заново. Так за 10 команд из 7 упражнений выпадут все,
 * а не 3–4 случайных. Повторов подряд нет и на стыке колод.
 */
function drillQueue(pool: DrillItem[], count: number): DrillItem[] {
  const queue: DrillItem[] = []
  while (queue.length < count) {
    const deck = shuffled(pool)
    if (deck.length > 1 && deck[0].id === queue[queue.length - 1]?.id) deck.push(deck.shift()!)
    queue.push(...deck)
  }
  return queue.slice(0, count)
}

interface Options {
  isOn: () => boolean
  /** Человек виден целиком */
  fullBody: () => boolean
  /** На что похожа поза; null — руки движутся */
  stance: () => GuardRead | null
  /** Забыть прошлые движения */
  forgetMoves: () => void
  say: (text: string) => void
  beep: (freq: number, ms: number) => void
}

/** Тренировка по командам: очередь упражнений, проверка стоек и ударов, счёт */
export function useDrill({ isOn, fullBody, stance, forgetMoves, say, beep }: Options) {
  const drillPick = useStorage<string[]>('hema-camera-drill', [
    'vom-tag',
    'ochs',
    'pflug',
    'alber',
    'langort',
    'oberhau',
    'stich'
  ])
  const drillCount = useStorage('hema-camera-drill-count', 10)
  const togglePick = (id: string) =>
    (drillPick.value = drillPick.value.includes(id)
      ? drillPick.value.filter((x) => x !== id)
      : [...drillPick.value, id])
  const drillPool = computed(() => DRILL_ALL.filter((d) => drillPick.value.includes(d.id)))

  const drill = ref<DrillState>({
    phase: 'idle',
    queue: [],
    index: 0,
    tries: 0,
    message: '',
    results: []
  })
  const drillItem = computed(() => drill.value.queue[drill.value.index] ?? null)
  const drillActive = computed(() => drill.value.phase !== 'idle' && drill.value.phase !== 'done')
  let holdSince = 0
  let lastFit = 0
  let wrongSince = 0
  let waitSince = 0
  /** Прошлое движение было другим ударом. С первого раза не поправляем: это мог быть замах или смена стойки */
  let other: StrikeKind | null = null
  let timers: number[] = []
  const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))

  function startDrill() {
    const pool = drillPool.value
    if (!pool.length || !isOn()) return
    const queue = drillQueue(pool, drillCount.value)
    drill.value = { phase: 'announce', queue, index: 0, tries: 0, message: '', results: [] }
    announce()
  }

  function stopDrill() {
    timers.forEach((t) => window.clearTimeout(t))
    timers = []
    drill.value = { ...drill.value, phase: 'idle', message: '' }
  }

  function announce() {
    const item = drillItem.value
    if (!item) return finishDrill()
    drill.value = { ...drill.value, phase: 'announce', tries: 0, message: '' }
    beep(880, 90)
    say(item.say)
    // Пауза, чтобы не засчитать позу, оставшуюся от прошлого упражнения
    later(1300, () => {
      drill.value = { ...drill.value, phase: 'wait' }
      listen()
    })
  }

  /** Начинаем ждать стойку или удар с чистого листа */
  function listen() {
    holdSince = wrongSince = 0
    waitSince = performance.now()
    other = null
    forgetMoves()
  }

  function succeed(note = '') {
    const d = drill.value
    const item = drillItem.value
    if (!item) return
    drill.value = {
      ...d,
      phase: 'success',
      message: note,
      results: [...d.results, { item, ok: true, tries: d.tries + 1 }]
    }
    beep(1175, 160)
    say(note ? `Верно. ${note}` : 'Верно')
    later(1500, nextItem)
  }

  function fail(message: string, spoken: string) {
    const d = drill.value
    const item = drillItem.value
    if (!item) return
    const tries = d.tries + 1
    if (tries >= 3) {
      drill.value = {
        ...d,
        phase: 'fail',
        tries,
        message: `${message} Переходим дальше.`,
        results: [...d.results, { item, ok: false, tries }]
      }
      say(`${spoken}. Дальше`)
      later(2600, nextItem)
      return
    }
    drill.value = { ...d, phase: 'fail', tries, message }
    beep(330, 220)
    say(spoken)
    later(2200, () => {
      if (drill.value.phase !== 'fail') return
      drill.value = { ...drill.value, phase: 'wait', message: '' }
      listen()
    })
  }

  function nextItem() {
    drill.value = { ...drill.value, index: drill.value.index + 1 }
    if (drill.value.index >= drill.value.queue.length) finishDrill()
    else announce()
  }

  /** Из скольких — родительный падеж: «из 10» синтез читает как «из десять» */
  const OF_TOTAL: Record<number, string> = { 5: 'пяти', 10: 'десяти', 20: 'двадцати' }
  const drillScore = computed(() => drill.value.results.filter((r) => r.ok).length)
  function finishDrill() {
    const total = drill.value.queue.length
    drill.value = { ...drill.value, phase: 'done', message: '' }
    say(`Тренировка окончена. Верно: ${drillScore.value} из ${OF_TOTAL[total] ?? total}`)
  }

  /** Кадр с камеры: проверяем текущее упражнение */
  function drillTick(now: number, strikes: TimedStrike[]) {
    if (drill.value.phase !== 'wait') return
    const item = drillItem.value
    if (!item || !fullBody()) return
    if (item.kind === 'guard') checkGuard(item, now)
    else checkStrike(item, strikes, now)
  }

  function checkGuard(item: Extract<DrillItem, { kind: 'guard' }>, now: number) {
    const s = stance()
    if (s && stanceFits(s, item.key)) {
      wrongSince = 0
      lastFit = now
      holdSince ||= now
      if (now - holdSince >= HOLD_MS) return succeed()
    } else if (now - lastFit > 250) holdSince = 0

    // Поправляем, только если человек замер и это точно другая стойка: пока меч переносят, молчим
    if (s?.best && stanceWrong(s, item.key)) {
      wrongSince ||= now
      if (now - wrongSince >= WRONG_MS)
        return fail(
          `Это похоже на ${GUARD_INFO[s.best].name}. Нужен ${item.name}: ${item.hint}.`,
          `Это ${spokenGuard(s.best)}. Нужен ${spokenGuard(item.key)}`
        )
    } else wrongSince = 0
    if (now - waitSince > 20000) fail(`Не дождался стойки ${item.name}.`, 'Не дождался стойки')
  }

  function checkStrike(
    item: Extract<DrillItem, { kind: 'strike' }>,
    strikes: TimedStrike[],
    now: number
  ) {
    const want = STRIKE_KIND_LABEL[item.accept[0]]
    for (const s of strikes) {
      if (s.fits.some((k) => item.accept.includes(k))) return succeed()
      // Поправляем, когда человек второй раз подряд уверенно сделал одно и то же, но не то
      if (s.fits.length > 1) continue
      if (other === s.kind) {
        const got = STRIKE_KIND_LABEL[s.kind]
        return fail(`Это ${got}, а нужен ${want}.`, `Это ${got}. Нужен ${want}`)
      }
      other = s.kind
    }
    // Удар не распознан за 20 с — не висим на нём вечно, подсказываем и идём дальше
    if (now - waitSince > 20000)
      fail(
        `Не увидел ${want === 'укол' ? 'укола' : 'удара'}. Начните из стойки, бейте до конца и на мгновение замрите.`,
        want === 'укол' ? 'Не увидел укола' : 'Не увидел удара'
      )
  }

  onBeforeUnmount(() => timers.forEach((t) => window.clearTimeout(t)))

  return {
    drillPick,
    drillCount,
    togglePick,
    drillPool,
    drill,
    drillItem,
    drillActive,
    drillScore,
    startDrill,
    stopDrill,
    drillTick
  }
}
