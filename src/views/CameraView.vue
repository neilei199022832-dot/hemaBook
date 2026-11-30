<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { onKeyStroke, useStorage } from '@vueuse/core'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import {
  Camera,
  CameraOff,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  CircleX,
  Circle,
  Hand,
  Maximize,
  Minimize,
  Pause,
  Play,
  RefreshCw,
  SwitchCamera
} from 'lucide-vue-next'
import {
  analyzeStrike,
  frameMetrics,
  HANDS_LABEL,
  P,
  type Check,
  type Lm,
  type PoseFrame,
  type Status,
  type StrikeAnalysis
} from '@/camera/analyze'
import { angleColor, drawSkeleton } from '@/camera/draw'
import { loadPose } from '@/camera/pose'
import { scenes } from '@/fencing/scenes'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import type { Technique } from '@/models/hema'
import { CAMERA_STRIKES as STRIKES } from '@/camera/strikes'
import FencingScene from '@/components/FencingScene.vue'

const hema = useHemaStore()
const route = useRoute()
const router = useRouter()

/** Выбранный удар — в адресе (?t=zornhau), чтобы на страницу можно было сослаться */
const strikes = computed(() =>
  STRIKES.map((id) => hema.getTechnique(id)).filter((t): t is Technique => !!t && !!scenes[t.id])
)
const strikeId = computed(() => (STRIKES.includes(String(route.query.t)) ? String(route.query.t) : 'oberhau'))
const strike = computed(() => hema.getTechnique(strikeId.value))
const pickStrike = (id: string) => router.replace({ query: { ...route.query, t: id } })

// ── Камера и модель ──
type State = 'off' | 'loading' | 'on' | 'error'
const state = ref<State>('off')
const error = ref('')
const facing = ref<'user' | 'environment'>('environment')
const video = ref<HTMLVideoElement>()
const canvas = ref<HTMLCanvasElement>()
let stream: MediaStream | null = null
let landmarker: PoseLandmarker | null = null
let raf = 0
let lastVideoTime = -1

const live = shallowRef<PoseFrame | null>(null)
const liveMetrics = computed(() => (live.value ? frameMetrics(live.value) : null))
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
  const ankles = Math.max(img[P.lAnkle].y, img[P.rAnkle].y)
  return ankles - img[P.nose].y < 0.38
})

// ── Полноэкранный режим: камера стоит в 3 м, всё должно читаться издалека ──
const stage = ref<HTMLElement>()
const immersive = ref(false)
async function setImmersive(on: boolean) {
  immersive.value = on
  try {
    if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen?.()
    if (!on && document.fullscreenElement) await document.exitFullscreen()
  } catch {
    /* iPhone не умеет полноэкранный режим для страниц — хватает фиксированного слоя */
  }
}
const onFullscreen = () => {
  if (!document.fullscreenElement && immersive.value) immersive.value = false
}
onMounted(() => document.addEventListener('fullscreenchange', onFullscreen))
onBeforeUnmount(() => document.removeEventListener('fullscreenchange', onFullscreen))
onKeyStroke('Escape', () => immersive.value && setImmersive(false))

// ── Запуск жестом: одна рука над головой, другая ниже плеч, держать секунду ──
const gestureOn = useStorage('hema-camera-gesture', true)
const gestureProgress = ref(0)
const GESTURE_MS = 900
let gestureSince = 0
/** После записи жест снова сработает, только когда рука опустится */
let gestureArmed = true

function handRaised(img: Lm[]): boolean {
  const ok = (i: number) => (img[i]?.visibility ?? 0) > 0.5
  if (![P.nose, P.lWrist, P.rWrist, P.lShoulder, P.rShoulder].every(ok)) return false
  const up = (w: number) => img[w].y < img[P.nose].y - 0.03
  const down = (w: number, sh: number) => img[w].y > img[sh].y
  return (up(P.lWrist) && down(P.rWrist, P.rShoulder)) || (up(P.rWrist) && down(P.lWrist, P.lShoulder))
}

function trackGesture(img: Lm[], now: number) {
  const raised = handRaised(img)
  if (!raised) gestureArmed = true
  const ready = gestureOn.value && fullBody.value && !recording.value && !countdown.value && gestureArmed
  if (!ready || !raised) {
    gestureSince = 0
    gestureProgress.value = 0
    return
  }
  gestureSince ||= now
  gestureProgress.value = Math.min(1, (now - gestureSince) / GESTURE_MS)
  if (gestureProgress.value >= 1) {
    gestureSince = 0
    gestureProgress.value = 0
    gestureArmed = false
    void record()
  }
}

type Tone = 'red' | 'amber' | 'green' | 'blue'
const TONE: Record<Tone, { ring: string; bar: string }> = {
  red: { ring: 'border-red-500', bar: 'bg-red-600/85' },
  amber: { ring: 'border-amber-400', bar: 'bg-amber-500/90' },
  green: { ring: 'border-emerald-500', bar: 'bg-emerald-600/85' },
  blue: { ring: 'border-sky-500', bar: 'bg-sky-600/90' }
}
const TONE_TEXT: Record<Status, string> = {
  good: 'text-emerald-400',
  warn: 'text-amber-400',
  bad: 'text-red-400',
  unknown: 'text-slate-400'
}
const showVerdict = ref(false)

/** Что показать крупно сверху */
const status = computed<{ tone: Tone; text: string; hint?: string }>(() => {
  if (countdown.value) return { tone: 'amber', text: 'Приготовьтесь', hint: 'Возьмите меч и встаньте в стойку' }
  if (recording.value) return { tone: 'blue', text: 'Запись — бейте!' }
  if (!live.value) return { tone: 'red', text: 'Не вижу вас', hint: 'Встаньте перед камерой' }
  if (!fullBody.value) return { tone: 'red', text: 'Отойдите дальше', hint: 'В кадре нужны голова и стопы' }
  if (tooSmall.value) return { tone: 'amber', text: 'Подойдите чуть ближе', hint: 'Вы слишком мелко в кадре' }
  if (gestureProgress.value > 0) return { tone: 'green', text: 'Держите руку…' }
  const next = gestureOn.value ? 'Поднимите одну руку над головой' : 'Нажмите «Записать»'
  if (showVerdict.value && result.value) return { tone: 'green', text: 'Готово', hint: `Следующий удар: ${next.toLowerCase()}` }
  return { tone: 'green', text: 'Можно начинать', hint: next }
})

/** Коротко для табло: у локтей — угол ведущей руки */
function shortValue(c: Check): string {
  if (c.id === 'elbows') {
    const nums = c.value.match(/\d+/g)?.map(Number) ?? []
    return nums.length ? `${Math.max(...nums)}°` : '—'
  }
  if (c.id === 'step') return c.value === 'нет' ? 'нет' : 'есть'
  return c.value
}

// ── Голос: итог слышно, даже если экран далеко ──
const canSpeak = 'speechSynthesis' in window
function say(text: string) {
  if (!canSpeak) return
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'ru-RU'
  const ru = speechSynthesis.getVoices().find((v) => v.lang.startsWith('ru'))
  if (ru) u.voice = ru
  speechSynthesis.cancel()
  speechSynthesis.speak(u)
}
const PHRASE: Partial<Record<Check['id'], Partial<Record<Status, string>>>> = {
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
    // На телефоне сразу во весь экран: его ставят в 3 м и смотрят издалека
    if (window.matchMedia('(pointer: coarse)').matches) void setImmersive(true)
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
  recording.value = false
  countdown.value = 0
  state.value = 'off'
  live.value = null
  void setImmersive(false)
}
async function flip() {
  facing.value = facing.value === 'user' ? 'environment' : 'user'
  if (state.value === 'on') {
    stopStream()
    await start()
  }
}
onBeforeUnmount(stopStream)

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
    gestureProgress.value = 0
    gestureSince = 0
    return
  }
  const frame: PoseFrame = { t: now / 1000, img, world, aspect: v.videoWidth / v.videoHeight }
  live.value = frame
  drawSkeleton(ctx, img, world)
  trackGesture(img, now)
  if (recording.value) {
    rec.push(frame)
    if (now - recStart >= REC_MS) finishRecording()
  }
}

// ── Запись удара ──
const REC_MS = 3500
const countdown = ref(0)
const recording = ref(false)
let rec: PoseFrame[] = []
let recStart = 0
const result = shallowRef<StrikeAnalysis | null>(null)
const recorded = shallowRef<PoseFrame[]>([])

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

function finishRecording() {
  recording.value = false
  beep(520, 200)
  const t0 = rec[0]?.t ?? 0
  recorded.value = rec.map((f) => ({ ...f, t: f.t - t0 }))
  result.value = analyzeStrike(recorded.value)
  replayIndex.value = result.value.found ? result.value.hit : 0
  showVerdict.value = true
  speakResult(result.value)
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
  // Тень момента удара для сравнения
  const r = result.value
  if (r?.found && replayIndex.value !== r.hit) drawSkeleton(ctx, recorded.value[r.hit].img, recorded.value[r.hit].world, { dim: true })
  drawSkeleton(ctx, f.img, f.world)
}
watch([replayIndex, result], () => nextTick(drawReplay))

function toggleReplay() {
  replaying.value = !replaying.value
  window.clearInterval(replayTimer)
  if (!replaying.value) return
  if (replayIndex.value >= recorded.value.length - 1) replayIndex.value = 0
  // Замедление в 4 раза
  replayTimer = window.setInterval(() => {
    if (replayIndex.value >= recorded.value.length - 1) {
      replaying.value = false
      window.clearInterval(replayTimer)
      return
    }
    replayIndex.value++
  }, 130)
}
onBeforeUnmount(() => window.clearInterval(replayTimer))

const STATUS: Record<Status, { icon: typeof CircleCheck; cls: string }> = {
  good: { icon: CircleCheck, cls: 'text-emerald-600 dark:text-emerald-400' },
  warn: { icon: CircleAlert, cls: 'text-amber-600 dark:text-amber-400' },
  bad: { icon: CircleX, cls: 'text-red-600 dark:text-red-400' },
  unknown: { icon: CircleHelp, cls: 'text-content-tertiary' }
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Проверка техники по камере</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Камера следит за суставами и измеряет то, что сложно почувствовать самому: выпрямлены ли руки в момент удара,
        был ли шаг и совпал ли он с ударом. Видео никуда не отправляется — всё считается на устройстве.
      </p>
    </header>

    <!-- Выбор удара -->
    <section class="flex flex-col gap-2">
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
          class="relative overflow-hidden bg-slate-900"
          :class="immersive ? 'fixed inset-0 z-[60] h-[100dvh] w-screen' : 'aspect-video w-full rounded-md'"
        >
          <template v-if="state === 'on'">
            <video
              ref="video"
              class="absolute inset-0 h-full w-full object-contain"
              :class="facing === 'user' ? '-scale-x-100' : ''"
              playsinline
              muted
            />
            <canvas
              ref="canvas"
              class="absolute inset-0 h-full w-full object-contain"
              :class="facing === 'user' ? '-scale-x-100' : ''"
            />
            <!-- Рамка цвета состояния: видна издалека -->
            <div class="pointer-events-none absolute inset-0 transition-colors" :class="[TONE[status.tone].ring, immersive ? 'border-[12px]' : 'border-4']" />

            <!-- Табло состояния -->
            <div
              class="absolute inset-x-0 top-0 flex items-center justify-center gap-3 px-4 text-center font-semibold text-white transition-colors"
              :class="[TONE[status.tone].bar, immersive ? 'py-4 text-2xl sm:text-4xl' : 'py-1.5 text-sm']"
              aria-live="assertive"
            >
              <span>{{ status.text }}</span>
              <span
                v-if="gestureProgress > 0"
                class="relative inline-block shrink-0 overflow-hidden rounded-full bg-white/30"
                :class="immersive ? 'h-3 w-24' : 'h-1.5 w-12'"
              >
                <span class="absolute inset-y-0 left-0 bg-white" :style="{ width: `${gestureProgress * 100}%` }" />
              </span>
            </div>
            <div v-if="status.hint" class="absolute inset-x-0 text-center text-white/90" :class="immersive ? 'top-20 text-lg sm:top-24 sm:text-2xl' : 'top-9 text-xs'">
              <span class="rounded-md bg-black/50 px-2 py-0.5">{{ status.hint }}</span>
            </div>

            <div
              v-if="countdown"
              class="absolute inset-0 flex items-center justify-center font-serif font-semibold text-white drop-shadow-lg"
              :class="immersive ? 'text-[40vmin]' : 'text-8xl'"
            >
              {{ countdown }}
            </div>

            <!-- Итог на весь экран: крупно, чтобы прочитать издалека -->
            <div
              v-if="immersive && showVerdict && result"
              class="absolute inset-x-3 bottom-3 flex flex-col gap-2 rounded-xl bg-black/70 p-4 text-white sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[28rem]"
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
            <div v-if="immersive" class="absolute top-20 right-3 flex flex-col gap-2 sm:top-24">
              <button class="rounded-full bg-black/60 p-3 text-white" aria-label="Выйти из полноэкранного режима" @click="setImmersive(false)">
                <Minimize class="size-6" />
              </button>
              <button class="rounded-full bg-black/60 p-3 text-white" aria-label="Другая камера" @click="flip">
                <SwitchCamera class="size-6" />
              </button>
              <button
                class="rounded-full bg-black/60 p-3 text-white"
                :aria-label="gestureOn ? 'Выключить запуск жестом' : 'Включить запуск жестом'"
                :class="gestureOn ? '' : 'opacity-50'"
                @click="gestureOn = !gestureOn"
              >
                <Hand class="size-6" />
              </button>
            </div>
            <button
              v-if="immersive"
              class="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white px-5 py-3 text-lg font-semibold text-slate-900 shadow-lg"
              :class="showVerdict && result ? 'hidden sm:flex' : ''"
              :disabled="recording || !!countdown"
              @click="record"
            >
              <Circle class="size-5 fill-red-600 text-red-600" /> Записать
            </button>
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
          <button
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
          Одному удобнее так: «Во весь экран», отойдите, дождитесь зелёной рамки и поднимите одну руку над головой на
          секунду. Затем три сигнала — возьмите меч и встаньте в стойку — и 3,5 секунды записи: сделайте один удар.
        </p>
      </div>

      <!-- Сейчас / как встать -->
      <aside class="flex min-w-0 flex-col gap-4">
        <div v-if="state === 'on'" class="card flex flex-col gap-2 p-4 text-sm">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Сейчас</h3>
          <template v-if="liveMetrics">
            <p class="font-medium">{{ HANDS_LABEL[liveMetrics.handsLevel] }}</p>
            <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt class="text-hint">Локти</dt>
              <dd>
                <span :style="{ color: angleColor(liveMetrics.elbowL) }">Л {{ Math.round(liveMetrics.elbowL) }}°</span>
                ·
                <span :style="{ color: angleColor(liveMetrics.elbowR) }">П {{ Math.round(liveMetrics.elbowR) }}°</span>
              </dd>
              <dt class="text-hint">Наклон</dt>
              <dd>{{ Math.round(liveMetrics.lean) }}°</dd>
              <dt class="text-hint">Стойка</dt>
              <dd>{{ Math.round(liveMetrics.stance * 100) }}% роста</dd>
            </dl>
            <p class="text-hint text-xs">Меч камера не видит: стойку угадываем по положению рук.</p>
          </template>
          <p v-else class="text-muted">Человек не найден — встаньте в кадр целиком.</p>
        </div>

        <div class="card flex flex-col gap-2 p-4 text-sm">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Как поставить камеру</h3>
          <ul class="text-muted list-disc space-y-1 pl-5">
            <li>Сбоку, на высоте пояса, в 2,5–3 м от вас.</li>
            <li>В кадре — вы целиком, от головы до стоп, с запасом для шага.</li>
            <li>Свет спереди или сбоку, не из окна за спиной.</li>
            <li>Одежда, отличная от фона; лучше без тёмного на тёмном.</li>
          </ul>
        </div>

        <div v-if="strike && scenes[strike.id]" class="card flex flex-col gap-2 p-3">
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-hint text-xs font-medium tracking-wider uppercase">Как должно быть</span>
            <RouterLink
              :to="{ name: RouteName.TechniquePage, params: { id: strike.id } }"
              class="text-sm font-medium text-primary hover:underline"
            >
              {{ strike.name.original }}
            </RouterLink>
          </div>
          <FencingScene :key="strike.id" :scene="scenes[strike.id]" compact />
        </div>
      </aside>
    </section>

    <!-- Результат -->
    <section v-if="result" class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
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
          Цифры приблизительные: модель угадывает суставы по видео, особенно дальнюю руку. Смотрите на них как на
          подсказку, а не на оценку.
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
          <button
            v-if="result.found"
            class="btn-ghost border border-border-default px-2.5 py-1.5 text-sm"
            @click="replayIndex = result.hit"
          >
            Удар
          </button>
        </div>
        <p class="text-hint text-xs">Повтор в замедлении. Бледный скелет — момент удара.</p>
      </div>
    </section>
  </div>
</template>
