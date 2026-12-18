<script setup lang="ts">
import { computed } from 'vue'
import type { StrikeAnalysis } from '@/camera/analyze'
import type { DrillItem } from '@/camera/drill'
import { STATUS, TONE_RGB, TONE_TEXT, shortValue, type HudStatus } from '@/camera/hud'
import type { DrillState } from '@/camera/useDrill'

/** Табло поверх видео: рамка, состояние, текущая команда, отсчёт и итог разбора */
const props = defineProps<{
  mode: 'drill' | 'analyze'
  immersive: boolean
  status: HudStatus
  gestureProgress: number
  drill: DrillState
  drillItem: DrillItem | null
  drillActive: boolean
  countdown: number
  /** Итог разбора, когда его пора показать */
  verdict: StrikeAnalysis | null
  /** Справа сверху миниатюра: надписи её обходят */
  thumb?: boolean
}>()

/** Отступ под миниатюру (ширина в --thumb). В узком видео надпись сдвигается влево, в широком остаётся по центру */
const aroundThumb = computed(() =>
  props.thumb ? 'pl-3 pr-[calc(var(--thumb)+2rem)] @xl:px-[calc(var(--thumb)+2rem)]' : ''
)

/** Подсказку под табло прячем, пока крупно показано упражнение */
const showHint = computed(
  () => !!props.status.hint && !(props.mode === 'drill' && (props.drill.phase === 'wait' || props.drill.phase === 'announce'))
)

/** Рамка: тонкая линия цвета состояния и мягкое свечение внутрь */
const frameStyle = computed(() => {
  const c = TONE_RGB[props.status.tone]
  return {
    boxShadow: `inset 0 0 0 1.5px rgb(${c} / 0.9), inset 0 0 28px 2px rgb(${c} / 0.45), inset 0 0 140px 24px rgb(${c} / 0.16)`
  }
})
const cornerStyle = computed(() => {
  const c = TONE_RGB[props.status.tone]
  return { borderColor: `rgb(${c})`, filter: `drop-shadow(0 0 6px rgb(${c} / 0.9))` }
})
const dotStyle = computed(() => {
  const c = TONE_RGB[props.status.tone]
  return { background: `rgb(${c})`, boxShadow: `0 0 10px 2px rgb(${c} / 0.8)` }
})
const CORNERS = [
  'top-3 left-3 rounded-tl-xl border-t-2 border-l-2',
  'top-3 right-3 rounded-tr-xl border-t-2 border-r-2',
  'bottom-3 left-3 rounded-bl-xl border-b-2 border-l-2',
  'right-3 bottom-3 rounded-br-xl border-r-2 border-b-2'
]
</script>

<template>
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
  <div
    class="pointer-events-none absolute inset-x-0 top-4 flex flex-col items-center gap-2"
    :class="aroundThumb || 'px-16'"
    aria-live="assertive"
  >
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
    class="pointer-events-none absolute inset-x-0 flex flex-col items-center gap-1 text-center text-white"
    :class="[immersive ? 'top-28 sm:top-32' : 'top-14', aroundThumb || 'px-4']"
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
    v-if="immersive && verdict"
    class="absolute inset-x-3 bottom-3 flex flex-col gap-2 rounded-2xl bg-slate-950/70 p-4 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[30rem]"
  >
    <p v-if="!verdict.found" class="text-xl">{{ verdict.reason }}</p>
    <template v-else>
      <div v-for="c in verdict.checks" :key="c.id" class="flex items-center gap-3">
        <component :is="STATUS[c.status].icon" class="size-8 shrink-0" :class="TONE_TEXT[c.status]" />
        <span class="min-w-0 flex-1 text-lg leading-tight sm:text-xl">{{ c.title }}</span>
        <span class="text-lg font-semibold tabular-nums sm:text-xl" :class="TONE_TEXT[c.status]">{{ shortValue(c) }}</span>
      </div>
    </template>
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
