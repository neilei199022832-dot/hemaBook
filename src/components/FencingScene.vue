<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useIntersectionObserver, useMediaQuery } from '@vueuse/core'
import { sceneAutoplay } from '@/stores/settings'
import { Activity, ChevronLeft, ChevronRight, Pause, Play, Snail, Spline } from 'lucide-vue-next'
import { segmentsOf } from '@/fencing/timeline'
import { leftLoad, standingLoad } from '@/fencing/weight'
import { CHAIN_LABEL, CHAIN_PARTS, chainAt } from '@/fencing/chain'
import type { Scene } from '@/fencing/types'
import { samplePose } from '@/fencing/timeline'
import SceneView from '@/components/SceneView.vue'
import { feedback } from '@/composables/useFeedback'
import { timeOfFrame } from '@/fencing/timeline'

const props = withDefaults(
  defineProps<{
    scene: Scene
    /** Внешнее управление проигрыванием (например, наведение на всю карточку) */
    active?: boolean
    /** Компактный режим для карточек: без подписей и кнопок */
    compact?: boolean
    /**
     * Разрешить 3D, если оно включено в настройках. По умолчанию — только в полном режиме:
     * у браузера ограничено число WebGL-холстов, а компактных превью на странице много.
     */
    allow3d?: boolean
    /** Проиграть один раз и остановиться на последнем кадре (эмулятор боя) */
    once?: boolean
    /**
     * Новое значение проигрывает сцену с начала. В отличие от key, компонент не пересоздаётся:
     * 3D-холст остаётся на месте, и бойцы не мигают между ходами
     */
    playKey?: number
    /** Сразу запустить проигрывание (например, после выбора исходной стойки) */
    autoplay?: boolean
    /** Подсветка кинетической цепи (v-model:chain); не задано — без кнопки */
    chain?: boolean
    /** Инструменты разбора: распределение веса и траектории */
    analysis?: boolean
  }>(),
  { active: undefined, compact: false, allow3d: undefined, once: false, playKey: undefined, autoplay: false, chain: undefined, analysis: false }
)

const emit = defineEmits<{ finished: []; 'update:chain': [value: boolean] }>()


/** Сенсорный экран без наведения */
const touch = useMediaQuery('(hover: none)')
const hovered = ref(false)
const tapped = ref(props.autoplay)
const slow = ref(false)
/** Сцена видна на экране — при включённом автопроигрывании она играет сама */
const box = ref<HTMLElement>()
const visible = ref(false)
useIntersectionObserver(
  () => (props.active === undefined ? box.value : undefined),
  ([e]) => (visible.value = (e?.intersectionRatio ?? 0) >= 0.5),
  { threshold: [0, 0.5, 1] }
)
/** Пауза, поставленная пользователем: держится и при наведении, и при автопроигрывании */
const paused = ref(false)
const playing = computed(
  () => props.active ?? (!paused.value && (hovered.value || tapped.value || (sceneAutoplay.value && visible.value)))
)
watch(tapped, (on) => on && (paused.value = false))
/** Кадр удерживается пальцем на шкале времени (или оставлен там после перемотки) */
const held = ref(false)

const posterTime = computed(() => timeOfFrame(props.scene, props.scene.poster ?? 0))
/** Конец однократного проигрывания: последний кадр плюс его выдержка */
const onceEnd = computed(() => {
  const f = props.scene.frames
  return timeOfFrame(props.scene, f.length - 1) + (f[f.length - 1].hold ?? 0.45)
})
const time = ref(posterTime.value)

let raf = 0
/** Продолжить цикл с текущего места, а не с начала */
let keepTime = false
let last = 0
const tick = (now: number) => {
  if (held.value) return
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  time.value += dt * (slow.value ? 0.4 : 1)
  // Режим одного действия: доиграть его и остановиться на последнем кадре
  if (stepEnd.value !== null && time.value >= stepEnd.value) {
    time.value = stepEnd.value
    return
  }
  if (props.once && time.value >= onceEnd.value) {
    time.value = onceEnd.value
    emit('finished')
    return
  }
  raf = requestAnimationFrame(tick)
}

// ── Переключение между действиями ──
/** Конец выбранного действия; null — обычный цикл */
const stepEnd = ref<number | null>(null)
/** С какого момента сцена пошла из покоя: до него вес к шагу не готовился */
const since = ref(-Infinity)
const stepMode = computed(() => stepEnd.value !== null)
/** Показывать анимацию, а не постер */
const shown = computed(() => playing.value || stepMode.value || held.value)

function startRaf() {
  cancelAnimationFrame(raf)
  last = performance.now()
  raf = requestAnimationFrame(tick)
}
/** Проиграть одно действие (переход в кадр i) и остановиться */
function playStep(i: number) {
  const { segs } = segmentsOf(props.scene)
  const seg = segs.find((s) => s.to === i && s.from === Math.max(0, i - 1)) ?? segs[0]
  time.value = since.value = seg.start
  stepEnd.value = seg.start + seg.move + Math.min(seg.hold, 0.6)
  startRaf()
}
/** Играть / пауза; из режима действия — продолжить весь цикл с текущего места */
function togglePlay() {
  // После перемотки — продолжить с выбранного места
  if (held.value) {
    held.value = false
    stepEnd.value = null
    if (playing.value) return startRaf()
    keepTime = true
    tapped.value = true
    return
  }
  if (stepMode.value) {
    stepEnd.value = null
    since.value = time.value
    keepTime = true
    tapped.value = true
    startRaf()
    return
  }
  if (playing.value) {
    tapped.value = false
    paused.value = true
  } else {
    paused.value = false
    tapped.value = true
  }
}

watch(
  playing,
  (on) => {
    if (stepMode.value) return
    cancelAnimationFrame(raf)
    if (on) {
      if (!keepTime) time.value = since.value = 0
      keepTime = false
      last = performance.now()
      raf = requestAnimationFrame(tick)
    } else {
      time.value = posterTime.value
    }
  },
  { immediate: true }
)
watch(
  () => props.scene,
  () => {
    stepEnd.value = null
    if (!playing.value) time.value = posterTime.value
  }
)
watch(
  () => props.playKey,
  () => {
    held.value = false
    stepEnd.value = null
    if (!playing.value) return
    time.value = 0
    startRaf()
  }
)
onBeforeUnmount(() => cancelAnimationFrame(raf))

// Цепь силы: удобнее смотреть замедленно, поэтому включение запускает медленный повтор
watch(
  () => props.chain,
  (on) => {
    if (on) {
      slow.value = true
      tapped.value = true
    }
  },
  { immediate: true }
)
// Траектории острия и рукояти
const paths = ref(false)
function togglePaths() {
  paths.value = !paths.value
  if (paths.value) {
    slow.value = true
    tapped.value = true
  }
}
/** Доля веса на левой ноге в текущий момент и какая нога впереди. Постер показывает стойку, а не миг прихода в неё */
const weight = computed(() => {
  const { me } = samplePose(props.scene, shown.value ? time.value : posterTime.value)
  const left = Math.round((shown.value ? leftLoad(props.scene, time.value, since.value, stepEnd.value ?? undefined) : standingLoad(me)) * 100)
  return { left, right: 100 - left, leftFront: me.lf[0] >= me.rf[0] }
})
const chainState = computed(() => (props.chain && playing.value ? chainAt(props.scene, time.value) : null))

const steps = computed(() =>
  props.scene.frames.map((f, i) => ({ i, caption: f.caption })).filter((s) => s.caption)
)
const current = computed(() =>
  shown.value ? samplePose(props.scene, time.value).frame : (props.scene.poster ?? 0)
)
/** Позиция текущего действия в списке шагов */
const currentStep = computed(() => {
  let k = 0
  steps.value.forEach((s, n) => {
    if (s.i <= current.value) k = n
  })
  return k
})
function stepBy(d: number) {
  if (!steps.value.length) return
  const from = shown.value ? currentStep.value : -1
  const n = Math.min(steps.value.length - 1, Math.max(0, from + d))
  playStep(steps.value[n].i)
}

// ── Шкала времени: перемотка пальцем или мышью ──
const total = computed(() => onceEnd.value)
const progress = computed(() => {
  const t = ((time.value % total.value) + total.value) % total.value
  return props.once ? Math.min(1, time.value / total.value) : t / total.value
})
/** Отметки шагов с подписями */
const ticks = computed(() => steps.value.map((s) => timeOfFrame(props.scene, s.i) / total.value))
const scrubBar = ref<HTMLElement | null>(null)
const scrubbing = ref(false)
function scrubTo(e: PointerEvent) {
  const r = scrubBar.value!.getBoundingClientRect()
  const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
  const before = samplePose(props.scene, time.value).frame
  time.value = k * total.value
  // Лёгкий щелчок вибрации при переходе через кадр
  if (samplePose(props.scene, time.value).frame !== before) feedback('tap')
}
function onScrubDown(e: PointerEvent) {
  scrubbing.value = true
  held.value = true
  stepEnd.value = null
  since.value = -Infinity
  cancelAnimationFrame(raf)
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  scrubTo(e)
}
function onScrubMove(e: PointerEvent) {
  if (scrubbing.value) scrubTo(e)
}
function onScrubUp() {
  if (!scrubbing.value) return
  scrubbing.value = false
  // Сцена, которая и так играет (эмулятор, наведение), продолжает с выбранного места; остальные ждут «Играть»
  if (playing.value) {
    held.value = false
    startRaf()
  }
}

defineExpose({ slow })
</script>

<template>
  <div class="flex flex-col gap-3">
    <div
      ref="box"
      class="relative cursor-pointer select-none"
      :class="compact ? 'h-full' : 'aspect-[16/9]'"
      @mouseenter="hovered = true"
      @mouseleave="hovered = false"
      @click="active === undefined && togglePlay()"
    >
      <SceneView :scene="scene" :time="time" :trail="shown" :allow3d="allow3d ?? !compact" :chain="!!chain && playing" :paths="paths && playing" />

      <!-- Легенда траекторий -->
      <div
        v-if="paths"
        class="pointer-events-none absolute bottom-2 left-2 flex items-center gap-2 rounded-full bg-surface-elevated/90 px-2 py-1 text-[11px] shadow-sm"
      >
        <span class="flex items-center gap-1"><span class="h-1 w-4 rounded bg-red-500" /> остриё</span>
        <span class="flex items-center gap-1"><span class="h-1 w-4 rounded bg-violet-600" /> рукоять</span>
      </div>

      <!-- Легенда цепи: какое звено сейчас работает -->
      <div
        v-if="chain"
        class="pointer-events-none absolute top-2 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-surface-elevated/90 px-2 py-1 text-[11px] shadow-sm"
      >
        <template v-for="(p, i) in CHAIN_PARTS" :key="p">
          <span
            class="rounded-full px-1.5 py-0.5 transition-colors"
            :style="{
              backgroundColor: `color-mix(in srgb, #34d399 ${Math.round((chainState?.[p] ?? 0) * 70)}%, transparent)`
            }"
          >
            {{ CHAIN_LABEL[p] }}
          </span>
          <span v-if="i < CHAIN_PARTS.length - 1" class="text-content-tertiary">→</span>
        </template>
      </div>

      <div
        v-if="!shown && !once && !(compact && touch)"
        class="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-surface-elevated/90 px-2 py-1 text-xs text-content-tertiary shadow-sm"
      >
        <Play class="size-3" /> {{ touch ? 'нажмите' : compact ? 'наведите' : 'наведите или нажмите' }}
      </div>
    </div>

    <!-- Шкала времени: ведите пальцем, чтобы перемотать -->
    <div
      v-if="!compact"
      ref="scrubBar"
      class="group relative -my-1 h-7 cursor-pointer touch-none select-none"
      role="slider"
      aria-label="Перемотка анимации"
      :aria-valuemin="0"
      :aria-valuemax="100"
      :aria-valuenow="Math.round(progress * 100)"
      title="Ведите, чтобы перемотать"
      @pointerdown="onScrubDown"
      @pointermove="onScrubMove"
      @pointerup="onScrubUp"
      @pointercancel="onScrubUp"
    >
      <div class="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-surface-muted" />
      <div class="absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full bg-primary/70" :style="{ width: `${progress * 100}%` }" />
      <div
        v-for="(k, i) in ticks"
        :key="i"
        class="absolute top-1/2 h-2.5 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-content-tertiary/60"
        :style="{ left: `${k * 100}%` }"
      />
      <div
        class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-elevated bg-primary shadow transition-[width,height] duration-150"
        :class="scrubbing ? 'size-5' : 'size-3.5 group-hover:size-4'"
        :style="{ left: `${progress * 100}%` }"
      />
    </div>

    <!-- Распределение веса между ногами. По левой и правой, а не по передней и задней: в шаге ноги меняются
         местами, и вес опорной ноги перескакивал бы через всю шкалу -->
    <div v-if="analysis && !compact" class="flex items-center gap-2 px-1 text-xs text-content-secondary" title="Примерная доля веса на ногах">
      <div class="w-20 shrink-0 text-right leading-tight tabular-nums">
        Левая {{ weight.left }}%
        <div class="text-[11px] text-content-tertiary">{{ weight.leftFront ? 'передняя' : 'задняя' }}</div>
      </div>
      <div class="relative h-2.5 flex-1 overflow-hidden rounded-full bg-surface-muted">
        <div class="absolute inset-y-0 left-0 rounded-full bg-sky-500/60" :style="{ width: `${weight.left}%` }" />
        <div class="absolute inset-y-0 left-1/2 w-px bg-content-tertiary/50" />
      </div>
      <div class="w-20 shrink-0 leading-tight tabular-nums">
        Правая {{ weight.right }}%
        <div class="text-[11px] text-content-tertiary">{{ weight.leftFront ? 'задняя' : 'передняя' }}</div>
      </div>
    </div>

    <div v-if="!compact" class="flex flex-col gap-3">
      <ol class="flex min-h-9 flex-col gap-1.5">
        <li
          v-for="(s, n) in steps"
          :key="s.i"
          class="flex cursor-pointer gap-3 rounded-md px-3 py-1.5 text-sm transition-colors"
          :class="
            s.i === current
              ? 'bg-primary-muted text-content'
              : 'hidden text-content-tertiary hover:bg-surface-hover hover:text-content sm:flex'
          "
          :title="'Показать это действие'"
          @click="playStep(s.i)"
        >
          <span class="w-4 shrink-0 font-semibold" :class="s.i === current ? 'text-primary' : ''">
            {{ n + 1 }}
          </span>
          <span>{{ s.caption }}</span>
        </li>
      </ol>
      <div v-if="active === undefined" class="flex flex-wrap gap-2">
        <div class="flex">
          <button
            class="btn-ghost rounded-r-none border border-border-default px-2 py-1.5"
            :disabled="steps.length < 2"
            title="Предыдущее действие"
            aria-label="Предыдущее действие"
            @click="stepBy(-1)"
          >
            <ChevronLeft class="size-4" />
          </button>
          <button
            class="btn-ghost rounded-l-none border border-l-0 border-border-default px-2 py-1.5"
            :disabled="steps.length < 2"
            title="Следующее действие"
            aria-label="Следующее действие"
            @click="stepBy(1)"
          >
            <ChevronRight class="size-4" />
          </button>
        </div>
        <button class="btn-ghost border border-border-default px-3 py-1.5 text-sm" @click="togglePlay">
          <Pause v-if="playing && !stepMode && !held" class="size-4" />
          <Play v-else class="size-4" />
          {{ playing && !stepMode && !held ? 'Пауза' : 'Играть' }}
        </button>
        <button
          class="btn border border-border-default px-3 py-1.5 text-sm"
          :class="slow ? 'bg-primary-muted text-primary' : 'hover:bg-surface-hover'"
          @click="slow = !slow"
        >
          <Snail class="size-4" /> Медленно
        </button>
        <button
          v-if="chain !== undefined"
          class="btn border border-border-default px-3 py-1.5 text-sm"
          :class="chain ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'hover:bg-surface-hover'"
          title="Подсветить, как сила идёт от ног к клинку"
          @click="emit('update:chain', !chain)"
        >
          <Activity class="size-4" /> Цепь силы
        </button>
        <button
          v-if="analysis"
          class="btn border border-border-default px-3 py-1.5 text-sm"
          :class="paths ? 'bg-violet-500/15 text-violet-600 dark:text-violet-400' : 'hover:bg-surface-hover'"
          title="Следы острия и рукояти: рукоять должна идти коротким путём"
          @click="togglePaths"
        >
          <Spline class="size-4" /> Траектории
        </button>
      </div>
    </div>
  </div>
</template>
