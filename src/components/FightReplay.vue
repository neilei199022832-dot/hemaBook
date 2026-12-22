<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-vue-next'
import type { ReplayMark, Scene } from '@/fencing/types'
import { samplePose, timeOfFrame } from '@/fencing/timeline'
import SceneView from '@/components/SceneView.vue'
import { feedback } from '@/composables/useFeedback'

const props = defineProps<{ scene: Scene; marks: ReplayMark[] }>()

const SPEEDS = [1, 0.5, 0.25] as const
const speed = ref<number>(1)
const time = ref(0)
const playing = ref(false)

const lastFrame = computed(() => props.scene.frames[props.scene.frames.length - 1])
const end = computed(
  () => timeOfFrame(props.scene, props.scene.frames.length - 1) + (lastFrame.value?.hold ?? 0.45)
)
/** Момент начала каждого хода на шкале */
const markTimes = computed(() =>
  props.marks.map((m) => {
    if (m.frame === 0) return 0
    // Ход начинается, когда закончилась выдержка последнего кадра предыдущего хода
    const prev = props.scene.frames[m.frame - 1]
    return timeOfFrame(props.scene, m.frame - 1) + (prev.hold ?? 0.45)
  })
)
const currentMove = computed(() => {
  let idx = 0
  markTimes.value.forEach((t, i) => {
    if (time.value >= t - 0.001) idx = i
  })
  return idx
})
const caption = computed(() => {
  const f = samplePose(props.scene, Math.min(time.value, end.value - 0.001)).frame
  return props.scene.frames[f]?.caption || props.marks[currentMove.value]?.label || ''
})

// ── Проигрывание ──
let raf = 0
let last = 0
function tick(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  time.value += dt * speed.value
  if (time.value >= end.value) {
    time.value = end.value
    playing.value = false
    return
  }
  raf = requestAnimationFrame(tick)
}
function play() {
  if (time.value >= end.value - 0.01) time.value = 0
  playing.value = true
  last = performance.now()
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(tick)
}
function pause() {
  playing.value = false
  cancelAnimationFrame(raf)
}
const toggle = () => (playing.value ? pause() : play())
function restart() {
  time.value = 0
  play()
}
function seek(t: number) {
  time.value = Math.min(Math.max(0, t), end.value)
}
function jump(delta: number) {
  const i = Math.min(Math.max(0, currentMove.value + delta), props.marks.length - 1)
  seek(markTimes.value[i])
}

// ── Шкала: клик и перетаскивание ──
const bar = ref<HTMLElement | null>(null)
const dragging = ref(false)
let wasPlaying = false
function seekFromEvent(e: PointerEvent) {
  const r = bar.value!.getBoundingClientRect()
  const before = currentMove.value
  seek(((e.clientX - r.left) / r.width) * end.value)
  // Переход через отметку хода — короткий щелчок вибрации
  if (currentMove.value !== before) feedback('tap')
}
function onBarDown(e: PointerEvent) {
  dragging.value = true
  wasPlaying = playing.value
  pause()
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  seekFromEvent(e)
}
function onBarMove(e: PointerEvent) {
  if (dragging.value) seekFromEvent(e)
}
function onBarUp() {
  if (!dragging.value) return
  dragging.value = false
  if (wasPlaying) play()
}

onMounted(play)
onBeforeUnmount(() => cancelAnimationFrame(raf))

const SIDE_DOT = { red: 'bg-red-700', blue: 'bg-[#3b5b8a]' } as const
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="aspect-[16/9] cursor-pointer select-none" @click="toggle">
      <SceneView :scene="scene" :time="time" />
    </div>

    <!-- Подпись текущего шага -->
    <div class="flex min-h-9 items-center gap-2 rounded-md bg-primary-muted px-3 py-1.5 text-sm">
      <span
        v-if="marks[currentMove]"
        class="size-2.5 shrink-0 rounded-full"
        :class="SIDE_DOT[marks[currentMove].side]"
      />
      <span>{{ caption }}</span>
    </div>

    <!-- Шкала времени с отметками ходов -->
    <div
      ref="bar"
      class="group relative h-9 cursor-pointer touch-none select-none"
      role="slider"
      :aria-valuemin="0"
      :aria-valuemax="end"
      :aria-valuenow="time"
      aria-label="Время повтора"
      @pointerdown="onBarDown"
      @pointermove="onBarMove"
      @pointerup="onBarUp"
      @pointercancel="onBarUp"
    >
      <div class="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-surface-muted" />
      <div
        class="absolute top-1/2 left-0 h-1.5 -translate-y-1/2 rounded-full bg-primary"
        :style="{ width: `${(time / end) * 100}%` }"
      />
      <div
        v-for="(t, i) in markTimes"
        :key="i"
        class="absolute top-1/2 h-3.5 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full"
        :class="SIDE_DOT[marks[i].side]"
        :style="{ left: `${(t / end) * 100}%` }"
      />
      <div
        class="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface-elevated bg-primary shadow transition-[width,height] duration-150"
        :class="dragging ? 'size-6' : 'size-4 group-hover:size-5'"
        :style="{ left: `${(time / end) * 100}%` }"
      />
    </div>

    <!-- Управление -->
    <div class="flex flex-wrap items-center gap-2">
      <button class="btn-primary px-3 py-1.5 text-sm" @click="toggle">
        <Pause v-if="playing" class="size-4" />
        <Play v-else class="size-4" />
        {{ playing ? 'Пауза' : 'Смотреть' }}
      </button>
      <button class="btn-ghost border border-border-default px-2.5 py-1.5" title="Предыдущий ход" @click="jump(-1)">
        <SkipBack class="size-4" />
      </button>
      <button class="btn-ghost border border-border-default px-2.5 py-1.5" title="Следующий ход" @click="jump(1)">
        <SkipForward class="size-4" />
      </button>
      <button class="btn-ghost border border-border-default px-2.5 py-1.5" title="Сначала" @click="restart">
        <RotateCcw class="size-4" />
      </button>

      <div class="ml-auto flex overflow-hidden rounded-md border border-border-default text-sm" role="group" aria-label="Скорость">
        <button
          v-for="s in SPEEDS"
          :key="s"
          class="cursor-pointer px-2.5 py-1.5 transition-colors"
          :class="speed === s ? 'bg-primary-muted text-primary' : 'hover:bg-surface-hover'"
          @click="speed = s"
        >
          {{ s === 1 ? '1×' : s === 0.5 ? '½×' : '¼×' }}
        </button>
      </div>
    </div>

    <!-- Ходы: клик — перейти к ходу -->
    <ol class="flex flex-col gap-1 text-sm">
      <li v-for="(m, i) in marks" :key="i">
        <button
          class="tap flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-left transition-colors"
          :class="i === currentMove ? 'bg-surface-hover text-content' : 'text-content-secondary hover:bg-surface-hover'"
          @click="seek(markTimes[i])"
        >
          <span class="w-4 shrink-0 text-xs text-content-tertiary">{{ i + 1 }}</span>
          <span class="size-2.5 shrink-0 rounded-full" :class="SIDE_DOT[m.side]" />
          <span class="flex-1">{{ m.label }}</span>
          <span v-if="m.note" class="text-hint text-xs">{{ m.note }}</span>
        </button>
      </li>
    </ol>
  </div>
</template>
