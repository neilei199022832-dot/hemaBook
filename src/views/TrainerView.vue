<script setup lang="ts">
import { feedback } from '@/composables/useFeedback'
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { onKeyStroke, useStorage } from '@vueuse/core'
import { RouterLink } from 'vue-router'
import { Bell, Pause, Play, Square, Timer, Volume2, Zap } from 'lucide-vue-next'
import { isGuard, type HemaTerm } from '@/models/hema'
import { kindLabels, kindOrder } from '@/utils/labels'
import { useHemaStore } from '@/stores/hema'
import { spokenRound, trainerCall } from '@/data/voicePhrases'
import { speak, stopSpeaking } from '@/composables/useSpeech'
import { preloadVoice } from '@/composables/recordedVoice'
import { useJournalStore } from '@/stores/journal'
import { RouteName } from '@/models/RouteName'
import VoiceSettings from '@/components/VoiceSettings.vue'

const hema = useHemaStore()
const journal = useJournalStore()

type Mode = 'call' | 'react'
/** Категория: вид техники или «стойки» */
type Category = string

interface Settings {
  mode: Mode
  categories: Category[]
  minGap: number
  maxGap: number
  reveal: number
  roundSec: number
  rounds: number
  restSec: number
  voice: boolean
  original: boolean
  beep: boolean
}

const settings = useStorage<Settings>(
  'hema-trainer',
  {
    mode: 'call',
    categories: ['guard', 'strike', 'masterStrike', 'thrust'],
    minGap: 2.5,
    maxGap: 5,
    reveal: 1.5,
    roundSec: 90,
    rounds: 3,
    restSec: 30,
    voice: true,
    original: false,
    beep: true
  },
  localStorage,
  { mergeDefaults: true }
)

const categoryOf = (t: HemaTerm): Category => (isGuard(t) ? 'guard' : t.kind)
const categoryLabel = (c: Category) => (c === 'guard' ? 'Стойки' : kindLabels[c as keyof typeof kindLabels])

/** Что противник делает и чем ответить (обратная связь к «против чего работает») */
const visibleIds = computed(() => new Set([...hema.visibleGuards, ...hema.visibleTechniques].map((t) => t.id)))
const answersOf = (id: string) => hema.getCounteredBy(id).filter((t) => visibleIds.value.has(t.id))

/** Все возможные «вызовы» режима до фильтра по категориям */
const universe = computed<HemaTerm[]>(() => {
  const all: HemaTerm[] = [...hema.visibleGuards, ...hema.visibleTechniques]
  return settings.value.mode === 'call' ? all : all.filter((t) => answersOf(t.id).length > 0)
})
const categories = computed(() =>
  ['guard', ...kindOrder].filter((c) => universe.value.some((t) => categoryOf(t) === c))
)
const pool = computed(() => universe.value.filter((t) => settings.value.categories.includes(categoryOf(t))))

function toggleCategory(c: Category) {
  const list = settings.value.categories
  settings.value.categories = list.includes(c) ? list.filter((x) => x !== c) : [...list, c]
}
watch(
  () => [settings.value.minGap, settings.value.maxGap],
  ([a, b]) => {
    if (a > b) settings.value.maxGap = a
  }
)

// ── Звук и голос ──
let audio: AudioContext | null = null
function beep(freq = 880, ms = 120, times = 1) {
  if (!settings.value.beep) return
  try {
    audio ??= new AudioContext()
    for (let i = 0; i < times; i++) {
      const t0 = audio.currentTime + i * (ms / 1000 + 0.08)
      const osc = audio.createOscillator()
      const gain = audio.createGain()
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0.0001, t0)
      gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000)
      osc.connect(gain).connect(audio.destination)
      osc.start(t0)
      osc.stop(t0 + ms / 1000 + 0.02)
    }
  } catch {
    /* без звука */
  }
}
function say(text: string) {
  if (settings.value.voice) void speak(text)
}

// ── Экран не гаснет во время тренировки ──
let lock: WakeLockSentinel | null = null
async function keepAwake(on: boolean) {
  try {
    if (on && !lock && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen')
    if (!on && lock) {
      await lock.release()
      lock = null
    }
  } catch {
    lock = null
  }
}

// ── Таймер ──
type Phase = 'idle' | 'ready' | 'work' | 'rest' | 'done'
const phase = ref<Phase>('idle')
const paused = ref(false)
const round = ref(1)
/** Внутренние часы тренировки, секунды; на паузе стоят */
const clock = ref(0)
const phaseEnd = ref(0)
let nextAt = 0
let revealAt = 0
const current = shallowRef<HemaTerm | null>(null)
const revealed = ref(false)
const count = ref(0)
/** Секунды работы, без отдыха и пауз */
let workSec = 0
/** Запись этой тренировки в журнале: в неё ученик сам отмечает ошибки */
const logged = ref<number | null>(null)
const errors = ref<number | null>(null)
/** Тренировка окончена или прервана — в журнал. Меньше трёх команд не считаем */
function log() {
  if (count.value < 3 || logged.value) return
  logged.value = journal.add({
    kind: 'trainer',
    title: settings.value.mode === 'call' ? 'команды' : 'реакция',
    seconds: workSec,
    actions: count.value,
    errors: null
  })
}
function markErrors(d: number) {
  if (!logged.value) return
  errors.value = Math.min(count.value, Math.max(0, (errors.value ?? 0) + d))
  journal.setErrors(logged.value, errors.value)
}

const left = computed(() => Math.max(0, Math.ceil(phaseEnd.value - clock.value)))
const leftText = computed(() => `${Math.floor(left.value / 60)}:${String(left.value % 60).padStart(2, '0')}`)
const running = computed(() => phase.value !== 'idle' && phase.value !== 'done')
const answers = computed(() => (current.value ? answersOf(current.value.id) : []))

const rand = (a: number, b: number) => a + Math.random() * (b - a)

function call() {
  const list = pool.value
  if (!list.length) return
  let t = list[Math.floor(Math.random() * list.length)]
  if (list.length > 1 && t.id === current.value?.id) t = list[(list.indexOf(t) + 1) % list.length]
  current.value = t
  count.value++
  revealed.value = false
  const s = settings.value
  revealAt = clock.value + s.reveal
  const gap = rand(s.minGap, s.maxGap)
  nextAt = clock.value + (s.mode === 'react' ? Math.max(gap, s.reveal + 1.2) : gap)
  beep(980, 90)
  // Вибрация — чтобы команду почувствовать, даже если телефон в кармане
  feedback('command', { sound: false })
  say(trainerCall(t, s.mode, s.original))
}

function startWork() {
  phase.value = 'work'
  phaseEnd.value = clock.value + settings.value.roundSec
  nextAt = clock.value + 1.2
  current.value = null
  beep(660, 350)
}

function endRound() {
  current.value = null
  if (round.value >= settings.value.rounds) {
    phase.value = 'done'
    log()
    beep(660, 200, 3)
    say('Тренировка окончена')
    void keepAwake(false)
    return
  }
  phase.value = 'rest'
  phaseEnd.value = clock.value + settings.value.restSec
  beep(520, 400)
  say('Отдых')
}

let last = 0
function tick() {
  const now = performance.now()
  const dt = Math.min(0.25, (now - last) / 1000)
  last = now
  if (!running.value || paused.value) return
  clock.value += dt
  if (phase.value === 'ready' && clock.value >= phaseEnd.value) startWork()
  else if (phase.value === 'work') {
    workSec += dt
    if (clock.value >= phaseEnd.value) endRound()
    else {
      if (settings.value.mode === 'react' && current.value && !revealed.value && clock.value >= revealAt) {
        revealed.value = true
      }
      if (clock.value >= nextAt) call()
    }
  } else if (phase.value === 'rest' && clock.value >= phaseEnd.value) {
    round.value++
    say(spokenRound(round.value))
    startWork()
  }
}

let timer = 0
onMounted(() => {
  last = performance.now()
  preloadVoice('trainer')
  timer = window.setInterval(tick, 100)
})
onBeforeUnmount(() => {
  window.clearInterval(timer)
  log()
  stopSpeaking()
  void keepAwake(false)
  void audio?.close()
})

function start() {
  if (!pool.value.length) return
  round.value = 1
  count.value = 0
  workSec = 0
  logged.value = null
  errors.value = null
  clock.value = 0
  current.value = null
  paused.value = false
  phase.value = 'ready'
  phaseEnd.value = 3
  beep(440, 100)
  say('Приготовьтесь')
  void keepAwake(true)
}
function stop() {
  log()
  phase.value = 'idle'
  current.value = null
  paused.value = false
  stopSpeaking()
  void keepAwake(false)
}
function togglePause() {
  if (!running.value) return start()
  paused.value = !paused.value
}
onKeyStroke(' ', (e) => {
  const tag = (e.target as HTMLElement | null)?.tagName
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'TEXTAREA') return
  e.preventDefault()
  togglePause()
})

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'call', label: 'Команды', hint: 'Называет приём — выполните его' },
  { id: 'react', label: 'Реакция', hint: 'Называет действие противника — ответьте' }
]

const PHASE_LABEL: Record<Phase, string> = {
  idle: '',
  ready: 'Приготовьтесь',
  work: 'Работа',
  rest: 'Отдых',
  done: 'Готово'
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Тренажёр реакции</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Положите телефон рядом и работайте с мечом. В режиме «Команды» тренажёр называет приём — выполните его.
        В режиме «Реакция» он называет действие противника, а через мгновение показывает верные ответы.
      </p>
    </header>

    <!-- Табло -->
    <section
      class="card flex min-h-[46vh] flex-col items-center justify-center gap-4 p-5 text-center sm:p-8"
      :class="phase === 'rest' ? 'bg-surface-muted' : ''"
    >
      <template v-if="phase === 'idle' || phase === 'done'">
        <p v-if="phase === 'done'" class="text-2xl font-semibold">Тренировка окончена · {{ count }} команд</p>
        <!-- Тренажёр не видит, как вы ответили: ошибки отмечает сам ученик -->
        <div v-if="logged" class="flex flex-col items-center gap-2 text-sm">
          <span>Сколько раз ошиблись или не успели?</span>
          <div class="flex items-center gap-3">
            <button class="btn-ghost min-w-11 border border-border-default" aria-label="Меньше ошибок" @click="markErrors(-1)">−</button>
            <b class="w-8 text-xl tabular-nums">{{ errors ?? '—' }}</b>
            <button class="btn-ghost min-w-11 border border-border-default" aria-label="Больше ошибок" @click="markErrors(1)">+</button>
          </div>
          <RouterLink :to="{ name: RouteName.JournalPage }" class="tap inline-flex items-center text-primary hover:underline">Записано в журнал</RouterLink>
        </div>
        <p class="text-muted max-w-md text-sm">
          {{ settings.rounds }} × {{ settings.roundSec }} с, отдых {{ settings.restSec }} с · команда каждые
          {{ settings.minGap }}–{{ settings.maxGap }} с · в наборе {{ pool.length }}
        </p>
        <button class="btn-primary px-6 py-3 text-lg" :disabled="!pool.length" :class="!pool.length ? 'opacity-50' : ''" @click="start">
          <Play class="size-5" /> {{ phase === 'done' ? 'Ещё раз' : 'Начать' }}
        </button>
        <p v-if="!pool.length" class="text-sm text-red-600 dark:text-red-400">Выберите хотя бы одну категорию ниже.</p>
      </template>

      <template v-else>
        <div class="text-hint flex w-full items-center justify-between text-sm">
          <span>Раунд {{ round }} / {{ settings.rounds }}</span>
          <span class="font-medium" :class="phase === 'work' ? 'text-primary' : ''">{{ PHASE_LABEL[phase] }}</span>
          <span class="flex items-center gap-1 font-mono tabular-nums"><Timer class="size-4" /> {{ leftText }}</span>
        </div>

        <div class="flex min-h-48 w-full flex-col items-center justify-center gap-3" aria-live="assertive">
          <template v-if="phase === 'work' && current">
            <span v-if="settings.mode === 'react'" class="text-hint text-sm tracking-wider uppercase">Противник</span>
            <span v-else-if="isGuard(current)" class="text-hint text-sm tracking-wider uppercase">Стойка</span>
            <span :key="count" class="font-serif text-[clamp(2rem,10vw,4.5rem)] leading-tight font-semibold break-words">
              {{ current.name.original }}
            </span>
            <span class="text-muted text-lg sm:text-2xl">{{ current.name.ru }}</span>

            <div v-if="settings.mode === 'react'" class="mt-2 min-h-16">
              <div v-if="revealed" class="flex flex-col items-center gap-2">
                <span class="text-hint text-xs tracking-wider uppercase">Ответ</span>
                <div class="flex flex-wrap justify-center gap-2">
                  <span
                    v-for="a in answers"
                    :key="a.id"
                    class="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-sm font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    {{ a.name.original }} <span class="font-normal opacity-70">· {{ a.name.ru }}</span>
                  </span>
                </div>
              </div>
              <span v-else class="text-hint text-sm">Ваш ответ?</span>
            </div>
          </template>
          <span v-else-if="phase === 'ready'" class="font-serif text-6xl font-semibold tabular-nums">{{ left }}</span>
          <span v-else-if="phase === 'rest'" class="text-muted text-2xl">Отдышитесь · следующий раунд через {{ left }} с</span>
          <span v-else class="text-hint text-lg">Ждите команду…</span>
        </div>

        <div class="flex gap-2">
          <button class="btn-ghost border border-border-default px-4 py-2" @click="togglePause">
            <component :is="paused ? Play : Pause" class="size-4" /> {{ paused ? 'Продолжить' : 'Пауза' }}
          </button>
          <button class="btn-ghost border border-border-default px-4 py-2" @click="stop">
            <Square class="size-4" /> Стоп
          </button>
        </div>
        <p class="text-hint hidden text-xs sm:block">Пробел — пауза</p>
      </template>
    </section>

    <!-- Настройки -->
    <section class="card flex flex-col gap-5 p-4" :class="running ? 'pointer-events-none opacity-60' : ''" :aria-disabled="running">
      <div class="flex flex-wrap items-center gap-2" role="tablist">
        <button
          v-for="m in MODES"
          :key="m.id"
          role="tab"
          :aria-selected="settings.mode === m.id"
          class="tap cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors"
          :class="settings.mode === m.id ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus'"
          :title="m.hint"
          @click="settings.mode = m.id"
        >
          <Zap v-if="m.id === 'react'" class="mr-1 inline size-3.5" />{{ m.label }}
        </button>
      </div>

      <div class="flex flex-col gap-2">
        <h2 class="text-hint text-xs font-medium tracking-wider uppercase">
          {{ settings.mode === 'call' ? 'Что называть' : 'Действия противника' }}
        </h2>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="c in categories"
            :key="c"
            type="button"
            class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
            :class="settings.categories.includes(c) ? 'border-primary bg-primary-muted text-primary' : 'border-border-default text-content-secondary hover:border-border-focus'"
            :aria-pressed="settings.categories.includes(c)"
            @click="toggleCategory(c)"
          >
            {{ categoryLabel(c) }}
          </button>
        </div>
        <p class="text-hint text-xs">Школа — по фильтру в шапке.</p>
      </div>

      <div class="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        <label class="flex flex-col gap-1 text-sm">
          <span class="flex justify-between"><span>Пауза между командами, от</span><b class="tabular-nums">{{ settings.minGap }} с</b></span>
          <input v-model.number="settings.minGap" type="range" min="1" max="10" step="0.5" class="accent-[var(--primary)]" />
        </label>
        <label class="flex flex-col gap-1 text-sm">
          <span class="flex justify-between"><span>до</span><b class="tabular-nums">{{ settings.maxGap }} с</b></span>
          <input v-model.number="settings.maxGap" type="range" min="1" max="12" step="0.5" class="accent-[var(--primary)]" />
        </label>
        <label v-if="settings.mode === 'react'" class="flex flex-col gap-1 text-sm">
          <span class="flex justify-between"><span>Ответ показать через</span><b class="tabular-nums">{{ settings.reveal }} с</b></span>
          <input v-model.number="settings.reveal" type="range" min="0.5" max="5" step="0.25" class="accent-[var(--primary)]" />
        </label>
        <label class="flex flex-col gap-1 text-sm">
          <span class="flex justify-between"><span>Длина раунда</span><b class="tabular-nums">{{ settings.roundSec }} с</b></span>
          <input v-model.number="settings.roundSec" type="range" min="30" max="300" step="15" class="accent-[var(--primary)]" />
        </label>
        <label class="flex flex-col gap-1 text-sm">
          <span class="flex justify-between"><span>Раундов</span><b class="tabular-nums">{{ settings.rounds }}</b></span>
          <input v-model.number="settings.rounds" type="range" min="1" max="10" step="1" class="accent-[var(--primary)]" />
        </label>
        <label class="flex flex-col gap-1 text-sm">
          <span class="flex justify-between"><span>Отдых</span><b class="tabular-nums">{{ settings.restSec }} с</b></span>
          <input v-model.number="settings.restSec" type="range" min="10" max="120" step="5" class="accent-[var(--primary)]" />
        </label>
      </div>

      <div class="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label class="tap flex cursor-pointer items-center gap-2">
          <input v-model="settings.voice" type="checkbox" class="size-4 accent-[var(--primary)]" />
          <Volume2 class="size-4 text-content-tertiary" /> Озвучивать
        </label>
        <label class="tap flex cursor-pointer items-center gap-2">
          <input v-model="settings.original" type="checkbox" class="size-4 accent-[var(--primary)]" />
          Оригинальные названия вслух
        </label>
        <label class="tap flex cursor-pointer items-center gap-2">
          <input v-model="settings.beep" type="checkbox" class="size-4 accent-[var(--primary)]" />
          <Bell class="size-4 text-content-tertiary" /> Сигнал
        </label>
      </div>
      <VoiceSettings v-if="settings.voice" />
    </section>
  </div>
</template>
