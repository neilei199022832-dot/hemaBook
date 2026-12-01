<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { onKeyStroke, useFullscreen, useStorage } from '@vueuse/core'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import {
  Camera,
  CameraOff,
  Check as CheckIcon,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleX,
  Circle,
  Cpu,
  Hand,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  Square,
  SwitchCamera
} from 'lucide-vue-next'
import {
  analyzeStrike,
  frameMetrics,
  P,
  type Check,
  type FrameMetrics,
  type Lm,
  type PoseFrame,
  type Status,
  type StrikeAnalysis
} from '@/camera/analyze'
import { GUARD_INFO, STRIKE_KIND, STRIKE_KIND_LABEL, leadElbow, readGuard, strikeKind, type GuardKey } from '@/camera/classify'
import { DRILL_ALL, DRILL_GUARDS, DRILL_STRIKES, HOLD_MS, SPOKEN, WRONG_MS, type DrillItem } from '@/camera/drill'
import { angleColor, drawSkeleton } from '@/camera/draw'
import { loadPose } from '@/camera/pose'
import { CAMERA_STRIKES as STRIKES } from '@/camera/strikes'
import { scenes } from '@/fencing/scenes'
import { isGuard, type Technique } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import FencingScene from '@/components/FencingScene.vue'

const hema = useHemaStore()
const route = useRoute()
const router = useRouter()

// ── Режим: тренировка по командам или разбор одного удара (?mode=analyze) ──
type Mode = 'drill' | 'analyze'
const mode = computed<Mode>(() => (route.query.mode === 'analyze' || route.query.t ? 'analyze' : 'drill'))
const setMode = (m: Mode) => {
  stopDrill()
  router.replace({ query: m === 'analyze' ? { mode: 'analyze', t: strikeId.value } : {} })
}

/** Выбранный удар для разбора — в адресе (?t=zornhau) */
const strikes = computed(() =>
  STRIKES.map((id) => hema.getTechnique(id)).filter((t): t is Technique => !!t && !!scenes[t.id])
)
const strikeId = computed(() => (STRIKES.includes(String(route.query.t)) ? String(route.query.t) : 'oberhau'))
const pickStrike = (id: string) => router.replace({ query: { mode: 'analyze', t: id } })

// ── Камера и модель ──
type State = 'off' | 'loading' | 'on' | 'error'
const state = ref<State>('off')
const error = ref('')
const facing = ref<'user' | 'environment'>('environment')
const mirror = computed(() => facing.value === 'user')
const video = ref<HTMLVideoElement>()
const canvas = ref<HTMLCanvasElement>()
let stream: MediaStream | null = null
let landmarker: PoseLandmarker | null = null
let raf = 0
let lastVideoTime = -1

const live = shallowRef<PoseFrame | null>(null)
const liveMetrics = shallowRef<FrameMetrics | null>(null)
/** Последние кадры — для сглаживания стойки и поиска удара в тренировке */
let history: PoseFrame[] = []
const guardHistory: (GuardKey | null)[] = []
const liveGuard = ref<GuardKey | null>(null)

/** Виден ли человек целиком: голова и обе лодыжки */
const fullBody = computed(() => {
  const img = live.value?.img
  if (!img) return false
  return [P.nose, P.lAnkle, P.rAnkle].every((i) => (img[i]?.visibility ?? 0) > 0.5 && img[i].y > 0 && img[i].y < 1)
})
/** Человек слишком мелко в кадре — точки будут неточными */
const tooSmall = computed(() => {
  const img = live.value?.img
  if (!img) return false
  return Math.max(img[P.lAnkle].y, img[P.rAnkle].y) - img[P.nose].y < 0.38
})

// ── Полноэкранный режим: камера стоит в 3 м, всё должно читаться издалека ──
const stage = ref<HTMLElement>()
const { isFullscreen, isSupported: fullscreenSupported, enter, exit } = useFullscreen(stage)
/** iPhone не умеет полноэкранный режим для элементов — тогда растягиваем слой поверх страницы */
const fallbackFull = ref(false)
const immersive = computed(() => isFullscreen.value || fallbackFull.value)
async function setImmersive(on: boolean) {
  if (fullscreenSupported.value) {
    try {
      if (on) await enter()
      else await exit()
      return
    } catch {
      /* браузер отказал — используем слой */
    }
  }
  fallbackFull.value = on
}
onKeyStroke('Escape', () => fallbackFull.value && setImmersive(false))

// ── Голос и сигналы ──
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

// ── Экран не гаснет, пока камера включена ──
let wake: WakeLockSentinel | null = null
async function keepAwake(on: boolean) {
  try {
    if (on && !wake && 'wakeLock' in navigator) wake = await navigator.wakeLock.request('screen')
    if (!on && wake) {
      await wake.release()
      wake = null
    }
  } catch {
    wake = null
  }
}

async function start() {
  error.value = ''
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    state.value = 'error'
    error.value = 'Камера работает только по https или на localhost. Откройте учебник с GitHub Pages.'
    return
  }
  state.value = 'loading'
  // На телефоне сразу во весь экран: его ставят в 3 м и смотрят издалека.
  // Вызываем до первого await — браузер разрешает полноэкранный режим только прямо по нажатию
  if (window.matchMedia('(pointer: coarse)').matches) void setImmersive(true)
  try {
    const [s, l] = await Promise.all([
      navigator.mediaDevices.getUserMedia({
        video: { facingMode: facing.value, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      }),
      loadPose()
    ])
    stream = s
    landmarker = l
    state.value = 'on'
    await nextTick()
    if (!video.value) return
    video.value.srcObject = s
    await video.value.play()
    lastVideoTime = -1
    raf = requestAnimationFrame(loop)
    void keepAwake(true)
  } catch (e) {
    stopStream()
    state.value = 'error'
    const name = (e as DOMException)?.name
    error.value =
      name === 'NotAllowedError'
        ? 'Доступ к камере запрещён. Разрешите его в настройках браузера для этого сайта.'
        : name === 'NotFoundError' || name === 'OverconstrainedError'
          ? 'Камера не найдена.'
          : `Не удалось запустить проверку: ${(e as Error)?.message ?? e}. Если вы без сети, откройте эту страницу один раз с интернетом — модель сохранится.`
  }
}

function stopStream() {
  cancelAnimationFrame(raf)
  void keepAwake(false)
  stream?.getTracks().forEach((t) => t.stop())
  stream = null
}
function stop() {
  stopStream()
  stopDrill()
  recording.value = false
  countdown.value = 0
  state.value = 'off'
  live.value = null
  liveMetrics.value = null
  void setImmersive(false)
}
async function flip() {
  facing.value = facing.value === 'user' ? 'environment' : 'user'
  if (state.value === 'on') {
    stopStream()
    await start()
  }
}
onBeforeUnmount(() => {
  stopStream()
  if (canSpeak) speechSynthesis.cancel()
  void audio?.close()
})

function loop() {
  raf = requestAnimationFrame(loop)
  const v = video.value
  const c = canvas.value
  if (!v || !c || !landmarker || v.readyState < 2 || v.currentTime === lastVideoTime) return
  lastVideoTime = v.currentTime
  const now = performance.now()
  const res = landmarker.detectForVideo(v, now)
  if (c.width !== v.videoWidth) c.width = v.videoWidth
  if (c.height !== v.videoHeight) c.height = v.videoHeight
  const ctx = c.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, c.width, c.height)
  const img = res.landmarks[0] as Lm[] | undefined
  const world = res.worldLandmarks[0] as Lm[] | undefined
  if (!img || !world) {
    live.value = null
    liveMetrics.value = null
    resetGesture()
    return
  }
  const frame: PoseFrame = { t: now / 1000, img, world, aspect: v.videoWidth / v.videoHeight }
  const m = frameMetrics(frame)
  live.value = frame
  liveMetrics.value = m
  drawSkeleton(ctx, img, world, { mirror: mirror.value, angles: m ? { l: m.elbowL, r: m.elbowR } : undefined })

  // Стойка — по большинству последних кадров, чтобы не мигала
  history.push(frame)
  while (history.length && frame.t - history[0].t > 3) history.shift()
  guardHistory.push(m ? readGuard(m) : null)
  if (guardHistory.length > 9) guardHistory.shift()
  liveGuard.value = majority(guardHistory)

  trackGesture(img, now)
  if (recording.value) {
    rec.push(frame)
    if (now - recStart >= REC_MS) finishRecording()
  }
  if (drill.value.phase === 'wait') drillTick(now, m)
}

function majority(xs: (GuardKey | null)[]): GuardKey | null {
  const count = new Map<GuardKey, number>()
  for (const x of xs) if (x) count.set(x, (count.get(x) ?? 0) + 1)
  let best: GuardKey | null = null
  let n = 0
  count.forEach((v, k) => {
    if (v > n) {
      best = k
      n = v
    }
  })
  return n >= Math.ceil(xs.length * 0.6) ? best : null
}

// ── Запуск жестом: одна рука над головой, другая ниже плеч, держать секунду ──
const gestureOn = useStorage('hema-camera-gesture', true)
const gestureProgress = ref(0)
const GESTURE_MS = 900
let gestureSince = 0
/** После срабатывания жест снова работает, только когда рука опустится */
let gestureArmed = true
function resetGesture() {
  gestureSince = 0
  gestureProgress.value = 0
}

function handRaised(img: Lm[]): boolean {
  const ok = (i: number) => (img[i]?.visibility ?? 0) > 0.5
  if (![P.nose, P.lWrist, P.rWrist, P.lShoulder, P.rShoulder].every(ok)) return false
  const up = (w: number) => img[w].y < img[P.nose].y - 0.03
  const down = (w: number, sh: number) => img[w].y > img[sh].y
  return (up(P.lWrist) && down(P.rWrist, P.rShoulder)) || (up(P.rWrist) && down(P.lWrist, P.lShoulder))
}

/** Жест запускает запись удара или тренировку; во время самой тренировки он не нужен */
const gestureWanted = computed(
  () =>
    gestureOn.value &&
    fullBody.value &&
    !recording.value &&
    !countdown.value &&
    (mode.value === 'analyze' || drill.value.phase === 'idle' || drill.value.phase === 'done')
)

function trackGesture(img: Lm[], now: number) {
  const raised = handRaised(img)
  if (!raised) gestureArmed = true
  if (!gestureWanted.value || !raised || !gestureArmed) return resetGesture()
  gestureSince ||= now
  gestureProgress.value = Math.min(1, (now - gestureSince) / GESTURE_MS)
  if (gestureProgress.value >= 1) {
    resetGesture()
    gestureArmed = false
    if (mode.value === 'analyze') void record()
    else startDrill()
  }
}

// ── Разбор одного удара: запись 3,5 с ──
const REC_MS = 3500
const countdown = ref(0)
const recording = ref(false)
let rec: PoseFrame[] = []
let recStart = 0
const result = shallowRef<StrikeAnalysis | null>(null)
const recorded = shallowRef<PoseFrame[]>([])
const showVerdict = ref(false)

async function record() {
  if (state.value !== 'on' || recording.value || countdown.value) return
  showVerdict.value = false
  for (let n = 3; n > 0; n--) {
    countdown.value = n
    beep(660, 120)
    await new Promise((r) => setTimeout(r, 1000))
    if (state.value !== 'on') return (countdown.value = 0)
  }
  countdown.value = 0
  beep(990, 250)
  rec = []
  recStart = performance.now()
  recording.value = true
}

/** Проверка, тот ли это удар: укол вместо удара сверху — ошибка */
function typeCheck(r: StrikeAnalysis, id: string): Check | null {
  const accept = STRIKE_KIND[id]
  if (!accept || !r.found) return null
  const kind = strikeKind(r)
  const want = STRIKE_KIND_LABEL[accept[0]]
  if (!kind)
    return {
      id: 'type',
      title: 'Вид удара',
      value: 'не понял',
      status: 'unknown',
      text: `Не удалось понять, удар это или укол. Нужен ${want}.`
    }
  const ok = accept.includes(kind)
  return {
    id: 'type',
    title: 'Вид удара',
    value: STRIKE_KIND_LABEL[kind],
    status: ok ? 'good' : 'bad',
    text: ok
      ? `Это ${want}, как и нужно.`
      : `Это похоже на ${STRIKE_KIND_LABEL[kind]}, а нужен ${want}. Остальные проверки — для того, что вы сделали.`
  }
}

function finishRecording() {
  recording.value = false
  beep(520, 200)
  const t0 = rec[0]?.t ?? 0
  recorded.value = rec.map((f) => ({ ...f, t: f.t - t0 }))
  const r = analyzeStrike(recorded.value)
  const type = typeCheck(r, strikeId.value)
  result.value = type ? { ...r, checks: [type, ...r.checks] } : r
  replayIndex.value = r.found ? r.hit : 0
  showVerdict.value = true
  speakResult(result.value)
}

const PHRASE: Partial<Record<Check['id'], Partial<Record<Status, string>>>> = {
  type: { bad: 'Не тот удар' },
  elbows: { good: 'Руки прямые', warn: 'Дотяните руки', bad: 'Локти согнуты' },
  step: { warn: 'Без шага' },
  timing: { warn: 'Шаг не вместе с ударом' },
  lean: { warn: 'Наклон великоват', bad: 'Сильный наклон' }
}
function speakResult(r: StrikeAnalysis) {
  if (!r.found) return say('Удар не найден')
  const parts = r.checks.map((c) => PHRASE[c.id]?.[c.status]).filter(Boolean)
  say(parts.length ? parts.join('. ') : 'Хорошо')
}

// ── Тренировка по командам ──
const drillPick = useStorage<string[]>('hema-camera-drill', ['vom-tag', 'ochs', 'pflug', 'alber', 'langort', 'oberhau', 'stich'])
const drillCount = useStorage('hema-camera-drill-count', 10)
const togglePick = (id: string) =>
  (drillPick.value = drillPick.value.includes(id) ? drillPick.value.filter((x) => x !== id) : [...drillPick.value, id])
const drillPool = computed(() => DRILL_ALL.filter((d) => drillPick.value.includes(d.id)))

interface DrillResult {
  item: DrillItem
  ok: boolean
  tries: number
}
interface DrillState {
  phase: 'idle' | 'announce' | 'wait' | 'success' | 'fail' | 'done'
  queue: DrillItem[]
  index: number
  tries: number
  message: string
  results: DrillResult[]
}
const drill = ref<DrillState>({ phase: 'idle', queue: [], index: 0, tries: 0, message: '', results: [] })
const drillItem = computed(() => drill.value.queue[drill.value.index] ?? null)
const drillActive = computed(() => drill.value.phase !== 'idle' && drill.value.phase !== 'done')
let holdSince = 0
let wrongSince = 0
let lastHint = 0
let waitSince = 0
let motion: { start: number; quietSince: number } | null = null
/** Почему последнее движение не засчитано ударом — для подсказки, если удара так и не будет */
let missReason = ''
let timers: number[] = []
const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms))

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

function startDrill() {
  const pool = drillPool.value
  if (!pool.length || state.value !== 'on') return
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
    holdSince = wrongSince = 0
    waitSince = performance.now()
    motion = null
    missReason = ''
  })
}

function succeed(note = '') {
  const d = drill.value
  const item = drillItem.value
  if (!item) return
  drill.value = { ...d, phase: 'success', message: note, results: [...d.results, { item, ok: true, tries: d.tries + 1 }] }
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
    holdSince = wrongSince = 0
    waitSince = performance.now()
    motion = null
    missReason = ''
  })
}

function nextItem() {
  drill.value = { ...drill.value, index: drill.value.index + 1 }
  if (drill.value.index >= drill.value.queue.length) finishDrill()
  else announce()
}

const drillScore = computed(() => drill.value.results.filter((r) => r.ok).length)
function finishDrill() {
  const total = drill.value.queue.length
  drill.value = { ...drill.value, phase: 'done', message: '' }
  say(`Тренировка окончена. Верно ${drillScore.value} из ${total}`)
}

function drillTick(now: number, m: FrameMetrics | null) {
  const item = drillItem.value
  if (!item || !m || !fullBody.value) return
  if (item.kind === 'guard') {
    const g = liveGuard.value
    if (g === item.key) {
      wrongSince = 0
      holdSince ||= now
      if (now - holdSince >= HOLD_MS) succeed()
      return
    }
    holdSince = 0
    if (g) {
      wrongSince ||= now
      if (now - wrongSince >= WRONG_MS && now - lastHint > 3500) {
        lastHint = now
        wrongSince = 0
        fail(
          `Это похоже на ${GUARD_INFO[g].name}. Нужен ${item.name}: ${item.hint}.`,
          `Это ${SPOKEN[g]}. Нужен ${SPOKEN[item.key]}`
        )
      }
    } else wrongSince = 0
    if (now - waitSince > 20000) fail(`Не дождался стойки ${item.name}.`, 'Пропускаем')
    return
  }

  // Удар не распознан за 20 с — не висим на нём вечно, подсказываем и идём дальше
  if (now - waitSince > 20000) {
    const want = STRIKE_KIND_LABEL[item.accept[0]]
    return fail(
      missReason
        ? `Не увидел ${want === 'укол' ? 'укола' : 'удара'}: ${missReason}`
        : `Не увидел ${want === 'укол' ? 'укола' : 'удара'}. Стойте боком к камере и бейте до прямых рук.`,
      'Не увидел. Пропускаем'
    )
  }

  // Удар: ждём быстрое движение рук, после остановки разбираем последние секунды
  const h = history
  if (h.length < 3) return
  const a = frameMetrics(h[h.length - 2])
  const dt = h[h.length - 1].t - h[h.length - 2].t || 1 / 30
  const speed = a ? Math.hypot(m.hands[0] - a.hands[0], m.hands[1] - a.hands[1]) / dt / m.scale : 0
  const t = now / 1000
  // Порог ниже, чем для удара: укол короткий, кисти идут медленнее, чем при рубящем ударе
  if (speed > 1.0) {
    motion ??= { start: t, quietSince: 0 }
    motion.quietSince = 0
  } else if (motion) {
    motion.quietSince ||= t
    if (t - motion.quietSince >= 0.3) {
      const from = motion.start - 1
      motion = null
      judgeStrike(item, h.filter((f) => f.t >= from))
    }
  }
}

function judgeStrike(item: Extract<DrillItem, { kind: 'strike' }>, frames: PoseFrame[]) {
  const r = analyzeStrike(frames)
  // Случайное движение или смена стойки — ждём дальше, но запоминаем, почему не засчитали
  if (!r.found) {
    missReason = r.reason?.replace(/^Не нашёл удара: /, '') ?? ''
    return
  }
  const kind = strikeKind(r)
  const want = STRIKE_KIND_LABEL[item.accept[0]]
  if (!kind || !item.accept.includes(kind)) {
    const got = kind ? STRIKE_KIND_LABEL[kind] : 'непонятное движение'
    return fail(`Это ${got}, а нужен ${want}.`, `Это ${got}. Нужен ${want}`)
  }
  const elbow = leadElbow(r.metrics[r.hit])
  if (elbow < 140) {
    return fail(
      `${want[0].toUpperCase() + want.slice(1)}, но локти согнуты (${Math.round(elbow)}°). Выпрямляйте руки к удару.`,
      'Локти согнуты. Ещё раз'
    )
  }
  succeed(elbow < 155 ? 'Дотяните руки' : '')
}

// ── Табло ──
type Tone = 'red' | 'amber' | 'green' | 'blue'
const TONE_RGB: Record<Tone, string> = {
  red: '239 68 68',
  amber: '245 158 11',
  green: '16 185 129',
  blue: '56 189 248'
}
const TONE_TEXT: Record<Status, string> = {
  good: 'text-emerald-400',
  warn: 'text-amber-400',
  bad: 'text-red-400',
  unknown: 'text-slate-400'
}

const status = computed<{ tone: Tone; text: string; hint?: string }>(() => {
  const d = drill.value
  if (countdown.value) return { tone: 'amber', text: 'Приготовьтесь', hint: 'Возьмите меч и встаньте в стойку' }
  if (recording.value) return { tone: 'blue', text: 'Запись — бейте!' }
  if (!live.value) return { tone: 'red', text: 'Не вижу вас', hint: 'Встаньте перед камерой' }
  if (!fullBody.value) return { tone: 'red', text: 'Отойдите дальше', hint: 'В кадре нужны голова и стопы' }
  if (tooSmall.value) return { tone: 'amber', text: 'Подойдите чуть ближе', hint: 'Вы слишком мелко в кадре' }
  if (mode.value === 'drill') {
    if (d.phase === 'success') return { tone: 'green', text: 'Верно!', hint: d.message || undefined }
    if (d.phase === 'fail') return { tone: 'red', text: 'Не то', hint: d.message }
    if (d.phase === 'announce') return { tone: 'blue', text: 'Слушайте команду' }
    if (d.phase === 'wait') return { tone: 'blue', text: drillItem.value?.kind === 'strike' ? 'Ударьте' : 'Примите стойку' }
    if (d.phase === 'done')
      return {
        tone: 'green',
        text: `Готово: ${drillScore.value} из ${d.queue.length}`,
        hint: gestureOn.value ? 'Поднимите руку — ещё раз' : undefined
      }
  }
  if (gestureProgress.value > 0) return { tone: 'green', text: 'Держите руку…' }
  const next = gestureOn.value
    ? 'Поднимите одну руку над головой'
    : mode.value === 'drill'
      ? 'Нажмите «Начать»'
      : 'Нажмите «Записать»'
  if (mode.value === 'analyze' && showVerdict.value && result.value)
    return { tone: 'green', text: 'Готово', hint: `Следующий удар: ${next.toLowerCase()}` }
  return { tone: 'green', text: 'Можно начинать', hint: next }
})
/** Подсказку под табло прячем, пока крупно показано упражнение */
const showHint = computed(
  () => !!status.value.hint && !(mode.value === 'drill' && (drill.value.phase === 'wait' || drill.value.phase === 'announce'))
)

/** Рамка: тонкая линия цвета состояния и мягкое свечение внутрь */
const frameStyle = computed(() => {
  const c = TONE_RGB[status.value.tone]
  return {
    boxShadow: `inset 0 0 0 1.5px rgb(${c} / 0.9), inset 0 0 28px 2px rgb(${c} / 0.45), inset 0 0 140px 24px rgb(${c} / 0.16)`
  }
})
const cornerStyle = computed(() => {
  const c = TONE_RGB[status.value.tone]
  return { borderColor: `rgb(${c})`, filter: `drop-shadow(0 0 6px rgb(${c} / 0.9))` }
})
const dotStyle = computed(() => {
  const c = TONE_RGB[status.value.tone]
  return { background: `rgb(${c})`, boxShadow: `0 0 10px 2px rgb(${c} / 0.8)` }
})
const CORNERS = [
  'top-3 left-3 rounded-tl-xl border-t-2 border-l-2',
  'top-3 right-3 rounded-tr-xl border-t-2 border-r-2',
  'bottom-3 left-3 rounded-bl-xl border-b-2 border-l-2',
  'right-3 bottom-3 rounded-br-xl border-r-2 border-b-2'
]

/** Коротко для табло: у локтей — угол ведущей руки */
function shortValue(c: Check): string {
  if (c.id === 'elbows') {
    const nums = c.value.match(/\d+/g)?.map(Number) ?? []
    return nums.length ? `${Math.max(...nums)}°` : '—'
  }
  if (c.id === 'step') return c.value === 'нет' ? 'нет' : 'есть'
  return c.value
}

// ── Повтор записи: скелет по кадрам ──
const replay = ref<HTMLCanvasElement>()
const replayIndex = ref(0)
const replaying = ref(false)
let replayTimer = 0
const replayFrame = computed(() => recorded.value[replayIndex.value] ?? null)

function drawReplay() {
  const c = replay.value
  const f = replayFrame.value
  if (!c || !f) return
  const w = 640
  const h = Math.round(w / f.aspect)
  if (c.width !== w) c.width = w
  if (c.height !== h) c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, w, h)
  const r = result.value
  if (r?.found && replayIndex.value !== r.hit) {
    const hf = recorded.value[r.hit]
    drawSkeleton(ctx, hf.img, hf.world, { dim: true, mirror: mirror.value })
  }
  const m = frameMetrics(f)
  drawSkeleton(ctx, f.img, f.world, { mirror: mirror.value, angles: m ? { l: m.elbowL, r: m.elbowR } : undefined })
}
watch([replayIndex, result], () => nextTick(drawReplay))

function toggleReplay() {
  replaying.value = !replaying.value
  window.clearInterval(replayTimer)
  if (!replaying.value) return
  if (replayIndex.value >= recorded.value.length - 1) replayIndex.value = 0
  replayTimer = window.setInterval(() => {
    if (replayIndex.value >= recorded.value.length - 1) {
      replaying.value = false
      window.clearInterval(replayTimer)
      return
    }
    replayIndex.value++
  }, 130)
}
onBeforeUnmount(() => {
  window.clearInterval(replayTimer)
  timers.forEach((t) => window.clearTimeout(t))
})

const STATUS: Record<Status, { icon: typeof CircleCheck; cls: string }> = {
  good: { icon: CircleCheck, cls: 'text-emerald-600 dark:text-emerald-400' },
  warn: { icon: CircleAlert, cls: 'text-amber-600 dark:text-amber-400' },
  bad: { icon: CircleX, cls: 'text-red-600 dark:text-red-400' },
  unknown: { icon: CircleHelp, cls: 'text-content-tertiary' }
}

/** Анимация «как должно быть»: в тренировке — текущего упражнения */
const refTerm = computed(() => {
  const id = mode.value === 'drill' ? drillItem.value?.id : strikeId.value
  return id ? hema.getTerm(id) : undefined
})
const refLink = computed(() =>
  refTerm.value
    ? { name: isGuard(refTerm.value) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: refTerm.value.id } }
    : undefined
)
const MODES: { id: Mode; label: string }[] = [
  { id: 'drill', label: 'Тренировка по командам' },
  { id: 'analyze', label: 'Разбор удара' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Проверка техники по камере</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Камера следит за суставами. В тренировке учебник называет стойку или удар и проверяет, что вы сделали именно
        это. В разборе — измеряет один удар: тот ли это удар, выпрямлены ли руки, был ли шаг. Видео никуда не
        отправляется.
      </p>
    </header>

    <div class="flex flex-wrap gap-2" role="tablist">
      <button
        v-for="m in MODES"
        :key="m.id"
        role="tab"
        :aria-selected="mode === m.id"
        class="cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors"
        :class="mode === m.id ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus'"
        @click="setMode(m.id)"
      >
        {{ m.label }}
      </button>
    </div>

    <!-- Настройки тренировки -->
    <section
      v-if="mode === 'drill'"
      class="card flex flex-col gap-3 p-4"
      :class="drillActive ? 'pointer-events-none opacity-60' : ''"
    >
      <div v-for="group in [{ title: 'Стойки', items: DRILL_GUARDS }, { title: 'Удары', items: DRILL_STRIKES }]" :key="group.title" class="flex flex-col gap-2">
        <h2 class="text-hint text-xs font-medium tracking-wider uppercase">{{ group.title }}</h2>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="d in group.items"
            :key="d.id"
            type="button"
            class="cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
            :class="drillPick.includes(d.id) ? 'border-primary bg-primary-muted text-primary' : 'border-border-default text-content-secondary hover:border-border-focus'"
            :aria-pressed="drillPick.includes(d.id)"
            @click="togglePick(d.id)"
          >
            {{ d.name }}
          </button>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2 text-sm">
        <span class="text-hint">Упражнений:</span>
        <button
          v-for="n in [5, 10, 20]"
          :key="n"
          type="button"
          class="cursor-pointer rounded-md border px-2.5 py-0.5 transition-colors"
          :class="drillCount === n ? 'border-primary text-primary' : 'border-border-default hover:border-border-focus'"
          @click="drillCount = n"
        >
          {{ n }}
        </button>
      </div>
    </section>

    <!-- Выбор удара для разбора -->
    <section v-else class="flex flex-col gap-2">
      <h2 class="text-hint text-xs font-medium tracking-wider uppercase">Что проверяем</h2>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="t in strikes"
          :key="t.id"
          type="button"
          class="cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
          :class="strikeId === t.id ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus'"
          @click="pickStrike(t.id)"
        >
          {{ t.name.original }}
        </button>
      </div>
    </section>

    <section class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
      <!-- Камера -->
      <div class="card flex min-w-0 flex-col gap-3 p-3">
        <div
          ref="stage"
          class="relative overflow-hidden bg-slate-950"
          :class="
            isFullscreen
              ? 'h-full w-full'
              : fallbackFull
                ? 'fixed inset-0 z-[60] h-[100dvh] w-screen'
                : 'aspect-video w-full rounded-xl'
          "
        >
          <template v-if="state === 'on'">
            <video
              ref="video"
              class="absolute inset-0 h-full w-full object-contain"
              :class="mirror ? '-scale-x-100' : ''"
              playsinline
              muted
            />
            <canvas ref="canvas" class="absolute inset-0 h-full w-full object-contain" />

            <!-- Рамка-видоискатель: свечение по краю и уголки -->
            <div
              class="pointer-events-none absolute inset-0 transition-[box-shadow] duration-500"
              :class="immersive ? '' : 'rounded-xl'"
              :style="frameStyle"
            />
            <div
              v-for="c in CORNERS"
              :key="c"
              class="pointer-events-none absolute transition-colors duration-500"
              :class="[immersive ? 'size-14' : 'size-7', c]"
              :style="cornerStyle"
            />
            <div
              v-if="mode === 'drill' && drill.phase === 'success'"
              :key="drill.index"
              class="hud-flash pointer-events-none absolute inset-0"
            />

            <!-- Табло состояния: плавающая «пилюля» -->
            <div class="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2 px-16" aria-live="assertive">
              <div
                class="flex items-center gap-3 rounded-full bg-slate-950/60 text-white shadow-[0_12px_36px_-12px_rgb(0_0_0/0.8)] ring-1 ring-white/15 backdrop-blur-md"
                :class="immersive ? 'px-6 py-3 text-2xl font-semibold sm:text-3xl' : 'px-3.5 py-1.5 text-sm font-medium'"
              >
                <span class="shrink-0 rounded-full" :class="immersive ? 'size-3.5' : 'size-2.5'" :style="dotStyle" />
                <span>{{ status.text }}</span>
                <span
                  v-if="gestureProgress > 0"
                  class="relative inline-block shrink-0 overflow-hidden rounded-full bg-white/25"
                  :class="immersive ? 'h-2.5 w-24' : 'h-1.5 w-12'"
                >
                  <span class="absolute inset-y-0 left-0 rounded-full bg-white" :style="{ width: `${gestureProgress * 100}%` }" />
                </span>
              </div>
              <span
                v-if="showHint"
                class="max-w-xl rounded-lg bg-slate-950/45 px-3 py-1 text-center text-white/90 backdrop-blur-sm"
                :class="immersive ? 'text-lg sm:text-2xl' : 'text-xs'"
              >
                {{ status.hint }}
              </span>
            </div>

            <!-- Тренировка: крупно, что делать -->
            <div
              v-if="mode === 'drill' && drillItem && drillActive"
              class="pointer-events-none absolute inset-x-0 flex flex-col items-center gap-1 px-4 text-center text-white"
              :class="immersive ? 'top-28 sm:top-32' : 'top-14'"
            >
              <span class="text-white/60" :class="immersive ? 'text-lg' : 'text-xs'">
                {{ drill.index + 1 }} / {{ drill.queue.length }} · {{ drillItem.kind === 'guard' ? 'стойка' : 'удар' }}
              </span>
              <span
                class="font-serif leading-none font-semibold drop-shadow-[0_4px_18px_rgb(0_0_0/0.75)]"
                :class="immersive ? 'text-[min(14vw,7rem)]' : 'text-3xl sm:text-4xl'"
              >
                {{ drillItem.name }}
              </span>
              <span class="text-white/85 drop-shadow" :class="immersive ? 'text-xl sm:text-2xl' : 'text-xs sm:text-sm'">
                {{ drillItem.ru }} — {{ drillItem.hint }}
              </span>
            </div>

            <div
              v-if="countdown"
              class="absolute inset-0 flex items-center justify-center font-serif font-semibold text-white drop-shadow-[0_6px_30px_rgb(0_0_0/0.8)]"
              :class="immersive ? 'text-[40vmin]' : 'text-8xl'"
            >
              {{ countdown }}
            </div>

            <!-- Итог разбора на весь экран -->
            <div
              v-if="immersive && mode === 'analyze' && showVerdict && result"
              class="absolute inset-x-3 bottom-3 flex flex-col gap-2 rounded-2xl bg-slate-950/70 p-4 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[30rem]"
            >
              <p v-if="!result.found" class="text-xl">{{ result.reason }}</p>
              <template v-else>
                <div v-for="c in result.checks" :key="c.id" class="flex items-center gap-3">
                  <component :is="STATUS[c.status].icon" class="size-8 shrink-0" :class="TONE_TEXT[c.status]" />
                  <span class="min-w-0 flex-1 text-lg leading-tight sm:text-xl">{{ c.title }}</span>
                  <span class="text-lg font-semibold tabular-nums sm:text-xl" :class="TONE_TEXT[c.status]">{{ shortValue(c) }}</span>
                </div>
              </template>
            </div>

            <!-- Управление в полноэкранном режиме -->
            <div v-if="immersive" class="absolute top-4 right-4 flex flex-col gap-2">
              <button class="rounded-full bg-slate-950/55 p-3 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-slate-900/70" aria-label="Выйти из полноэкранного режима" @click="setImmersive(false)">
                <Minimize class="size-6" />
              </button>
              <button class="rounded-full bg-slate-950/55 p-3 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-slate-900/70" aria-label="Другая камера" @click="flip">
                <SwitchCamera class="size-6" />
              </button>
              <button
                class="rounded-full bg-slate-950/55 p-3 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-slate-900/70"
                :aria-label="gestureOn ? 'Выключить запуск жестом' : 'Включить запуск жестом'"
                :class="gestureOn ? '' : 'opacity-50'"
                @click="gestureOn = !gestureOn"
              >
                <Hand class="size-6" />
              </button>
            </div>
            <div v-if="immersive" class="absolute bottom-4 left-4 flex gap-2">
              <button
                v-if="mode === 'analyze' && !(showVerdict && result)"
                class="flex items-center gap-2 rounded-full bg-white/95 px-5 py-3 text-lg font-semibold text-slate-900 shadow-[0_12px_36px_-10px_rgb(0_0_0/0.8)] ring-1 ring-black/5 disabled:opacity-50"
                :disabled="recording || !!countdown"
                @click="record"
              >
                <Circle class="size-5 fill-red-500 text-red-500" /> Записать
              </button>
              <button v-if="mode === 'drill' && !drillActive" class="flex items-center gap-2 rounded-full bg-white/95 px-5 py-3 text-lg font-semibold text-slate-900 shadow-[0_12px_36px_-10px_rgb(0_0_0/0.8)] ring-1 ring-black/5 disabled:opacity-50" :disabled="!drillPool.length" @click="startDrill">
                <Play class="size-5" /> Начать
              </button>
              <button v-if="mode === 'drill' && drillActive" class="flex items-center gap-2 rounded-full bg-white/95 px-5 py-3 text-lg font-semibold text-slate-900 shadow-[0_12px_36px_-10px_rgb(0_0_0/0.8)] ring-1 ring-black/5 disabled:opacity-50" @click="stopDrill">
                <Square class="size-5" /> Стоп
              </button>
            </div>
          </template>
          <div v-else class="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-slate-200">
            <template v-if="state === 'loading'">
              <RefreshCw class="size-8 animate-spin" />
              <span class="text-sm">Запускаю камеру и загружаю модель…</span>
            </template>
            <template v-else>
              <CameraOff v-if="state === 'error'" class="size-8 text-red-400" />
              <Camera v-else class="size-8" />
              <span v-if="state === 'error'" class="max-w-md text-sm">{{ error }}</span>
              <button class="btn-primary" @click="start">
                <Camera class="size-4" /> {{ state === 'error' ? 'Попробовать снова' : 'Включить камеру' }}
              </button>
            </template>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <template v-if="mode === 'drill'">
            <button
              v-if="!drillActive"
              class="btn-primary"
              :disabled="state !== 'on' || !drillPool.length"
              :class="state !== 'on' || !drillPool.length ? 'opacity-50' : ''"
              @click="startDrill"
            >
              <Play class="size-4" /> Начать тренировку
            </button>
            <button v-else class="btn-primary" @click="stopDrill"><Square class="size-4" /> Остановить</button>
          </template>
          <button
            v-else
            class="btn-primary"
            :disabled="state !== 'on' || recording || !!countdown"
            :class="state !== 'on' || recording || countdown ? 'opacity-50' : ''"
            @click="record"
          >
            <Circle class="size-4 fill-current" /> Записать удар
          </button>
          <button v-if="state === 'on'" class="btn-ghost border border-border-default" @click="setImmersive(true)">
            <Maximize class="size-4" /> Во весь экран
          </button>
          <label class="flex cursor-pointer items-center gap-2 text-sm">
            <input v-model="gestureOn" type="checkbox" class="size-4 accent-[var(--primary)]" />
            Запуск поднятой рукой
          </label>
          <button class="btn-ghost border border-border-default" title="Другая камера" @click="flip">
            <SwitchCamera class="size-4" /> <span class="hidden sm:inline">{{ facing === 'user' ? 'Фронтальная' : 'Основная' }}</span>
          </button>
          <button v-if="state === 'on'" class="btn-ghost ml-auto border border-border-default" @click="stop">
            <CameraOff class="size-4" /> Выключить
          </button>
        </div>
        <p class="text-hint text-xs">
          <template v-if="mode === 'drill'">
            Нажмите «Во весь экран», отойдите, дождитесь зелёной рамки и поднимите одну руку над головой на секунду —
            тренировка начнётся. Учебник назовёт стойку или удар; стойку держите, пока рамка не вспыхнет зелёным.
          </template>
          <template v-else>
            Поднимите одну руку над головой на секунду (или нажмите «Записать»). Три сигнала — возьмите меч и встаньте в
            стойку, затем 3,5 секунды записи: сделайте один удар.
          </template>
        </p>
      </div>

      <!-- Сейчас / как встать -->
      <aside class="flex min-w-0 flex-col gap-4">
        <div v-if="state === 'on'" class="card flex flex-col gap-2 p-4 text-sm">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Сейчас</h3>
          <template v-if="liveMetrics">
            <p class="font-medium">
              {{ liveGuard ? `Похоже на ${GUARD_INFO[liveGuard].name} — ${GUARD_INFO[liveGuard].hint}` : 'Между стойками' }}
            </p>
            <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt class="text-hint">Локти</dt>
              <dd>
                <span :style="{ color: angleColor(liveMetrics.elbowL) }">Л {{ Math.round(liveMetrics.elbowL) }}°</span>
                ·
                <span :style="{ color: angleColor(liveMetrics.elbowR) }">П {{ Math.round(liveMetrics.elbowR) }}°</span>
                <span class="text-hint"> ({{ liveMetrics.side ? 'по картинке' : 'по 3D' }})</span>
              </dd>
              <dt class="text-hint">Наклон</dt>
              <dd>{{ Math.round(liveMetrics.lean) }}°</dd>
              <dt class="text-hint">Рукоять</dt>
              <dd>{{ liveMetrics.handsGap >= 0.05 ? `${Math.round(liveMetrics.blade)}° к горизонту` : 'кисти слились' }}</dd>
            </dl>
            <p class="text-hint text-xs">Меч камера не видит: стойку угадываем по рукам и линии между кистями.</p>
          </template>
          <p v-else class="text-muted">Человек не найден — встаньте в кадр целиком.</p>
        </div>

        <div class="card flex flex-col gap-2 p-4 text-sm">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Как поставить камеру</h3>
          <ul class="text-muted list-disc space-y-1 pl-5">
            <li>Сбоку, на высоте пояса, в 2,5–3 м от вас.</li>
            <li>В кадре — вы целиком, от головы до стоп, с запасом для шага.</li>
            <li>Свет спереди или сбоку, не из окна за спиной.</li>
            <li>Рукоять держите двумя руками, правая — у крестовины.</li>
          </ul>
        </div>

        <div v-if="refTerm && refLink && scenes[refTerm.id]" class="card flex flex-col gap-2 p-3">
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-hint text-xs font-medium tracking-wider uppercase">Как должно быть</span>
            <RouterLink :to="refLink" class="text-sm font-medium text-primary hover:underline">
              {{ refTerm.name.original }}
            </RouterLink>
          </div>
          <FencingScene :key="refTerm.id" :scene="scenes[refTerm.id]" compact />
        </div>
      </aside>
    </section>

    <!-- Итог тренировки -->
    <section v-if="mode === 'drill' && drill.results.length" class="card flex flex-col gap-3 p-4">
      <h2 class="text-xl font-semibold">
        Тренировка · верно {{ drillScore }} из {{ drill.phase === 'done' ? drill.queue.length : drill.results.length }}
      </h2>
      <ol class="grid gap-1.5 sm:grid-cols-2">
        <li v-for="(r, i) in drill.results" :key="i" class="flex items-center gap-2 text-sm">
          <CheckIcon v-if="r.ok" class="size-4 text-emerald-600 dark:text-emerald-400" />
          <CircleX v-else class="size-4 text-red-600 dark:text-red-400" />
          <span class="font-medium">{{ r.item.name }}</span>
          <span class="text-hint">{{ r.ok ? (r.tries > 1 ? `с ${r.tries}-й попытки` : 'с первой попытки') : 'не получилось' }}</span>
        </li>
      </ol>
    </section>

    <!-- Результат разбора -->
    <section v-if="mode === 'analyze' && result" class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      <div class="card flex min-w-0 flex-col gap-3 p-4">
        <h2 class="text-xl font-semibold">Разбор удара</h2>
        <p v-if="!result.found" class="text-muted flex gap-2 text-sm">
          <CircleHelp class="mt-0.5 size-4 shrink-0" /> {{ result.reason }}
        </p>
        <ul v-else class="flex flex-col gap-3">
          <li v-for="c in result.checks" :key="c.id" class="flex gap-3">
            <component :is="STATUS[c.status].icon" class="mt-0.5 size-5 shrink-0" :class="STATUS[c.status].cls" />
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="text-sm">
                <span class="font-semibold">{{ c.title }}</span>
                <span class="text-hint"> · {{ c.value }}</span>
              </span>
              <span class="text-muted text-sm leading-relaxed">{{ c.text }}</span>
            </div>
          </li>
        </ul>
        <p class="text-hint text-xs">
          Цифры приблизительные: модель угадывает суставы по видео. Смотрите на них как на подсказку, а не на оценку.
        </p>
      </div>

      <div v-if="recorded.length" class="card flex min-w-0 flex-col gap-3 p-3">
        <canvas ref="replay" class="aspect-video w-full rounded-md bg-slate-900" />
        <div class="flex items-center gap-2">
          <button class="btn-ghost border border-border-default p-2" :aria-label="replaying ? 'Пауза' : 'Повтор'" @click="toggleReplay">
            <component :is="replaying ? Pause : Play" class="size-4" />
          </button>
          <input
            v-model.number="replayIndex"
            type="range"
            min="0"
            :max="recorded.length - 1"
            class="min-w-0 flex-1 accent-[var(--primary)]"
            aria-label="Кадр записи"
          />
          <button v-if="result.found" class="btn-ghost border border-border-default px-2.5 py-1.5 text-sm" @click="replayIndex = result.hit">
            Удар
          </button>
        </div>
        <p class="text-hint text-xs">Повтор в замедлении. Бледный скелет — момент удара.</p>
      </div>
    </section>

    <!-- Как это работает -->
    <details class="card p-4 text-sm">
      <summary class="flex cursor-pointer items-center gap-2 font-semibold">
        <Cpu class="size-4 text-primary" /> Как это работает
      </summary>
      <div class="text-muted mt-3 flex max-w-3xl flex-col gap-2 leading-relaxed">
        <p>
          <b class="text-content">Модель.</b> MediaPipe Pose Landmarker от Google, вариант «full». Это две нейросети:
          первая находит человека в кадре, вторая ставит на нём 33 точки — нос, глаза, уши, плечи, локти, запястья,
          пальцы, таз, колени, лодыжки, стопы. Для каждой точки есть координаты на картинке и примерная 3D-позиция в
          метрах относительно таза.
        </p>
        <p>
          <b class="text-content">Где она работает.</b> Прямо в браузере: библиотека — WebAssembly, вычисления — на
          видеокарте через WebGL (если не получается — на процессоре). Файл модели (около 9 МБ) лежит в самом учебнике, в
          папке <code>models</code>, библиотека — в <code>mediapipe/wasm</code>. После первого запуска оба сохраняются
          в браузере и работают без интернета. Видео не покидает устройство.
        </p>
        <p>
          <b class="text-content">Что считает учебник.</b> Углы в локтях: при съёмке сбоку — по картинке (это точнее),
          иначе — по 3D-точкам. Вытянутость рук — расстояние от плеч до кистей, делённое на длину руки. Шаг — смещение
          таза. Момент удара — кадр, где кисти быстро ушли вперёд от плеч (по 3D-точкам, поэтому укол из Pflug тоже
          виден, хотя расстояние от плеч до кистей в нём почти не меняется); смена стойки кисти вперёд не выносит и
          ударом не считается. Стойка — по высоте кистей относительно
          головы, плеч и таза и по линии между кистями: обе руки держат рукоять, поэтому эта линия идёт вдоль клинка.
          Удар от укола отличается тем, что при ударе рукоять проворачивается больше чем на четверть круга, а при уколе
          остриё всё время смотрит вперёд.
        </p>
        <p>
          <b class="text-content">Ограничения.</b> Самого меча модель не видит. Дальняя рука при съёмке сбоку закрыта
          корпусом, поэтому оценка идёт по ближней. При 30 кадрах в секунду быстрый удар занимает 5–8 кадров — для
          локтей и шага хватает, для точной траектории острия нет. Пороги подобраны на синтетических данных и будут
          уточняться по реальным записям.
        </p>
      </div>
    </details>
  </div>
</template>

<style scoped>
/* Вспышка «верно»: зелёное свечение от краёв */
.hud-flash {
  background: radial-gradient(ellipse at center, rgb(16 185 129 / 0) 45%, rgb(16 185 129 / 0.38) 100%);
  animation: hud-flash 1.4s ease-out both;
}
@keyframes hud-flash {
  0% {
    opacity: 0;
  }
  15% {
    opacity: 1;
  }
  100% {
    opacity: 0;
  }
}
</style>
