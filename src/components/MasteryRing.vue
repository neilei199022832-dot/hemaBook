<script setup lang="ts">
import { computed } from 'vue'
import { MASTERED, masteryLabel } from '@/stores/mastery'

/** Кольцо с процентом изучения. Пунктир — тему ещё не начинали, заливка — освоена */
const props = withDefaults(defineProps<{ score: number; size?: number; due?: boolean }>(), { size: 40, due: false })

const R = 16
const LEN = 2 * Math.PI * R
const label = computed(() => `${masteryLabel(props.score)}: ${props.score}%${props.due ? ', пора повторить' : ''}`)
</script>

<template>
  <span
    class="relative inline-flex shrink-0 items-center justify-center"
    :style="{ width: `${size}px`, height: `${size}px` }"
    role="img"
    :aria-label="label"
    :title="label"
  >
    <svg viewBox="0 0 40 40" class="absolute inset-0 size-full -rotate-90">
      <circle
        cx="20"
        cy="20"
        :r="R"
        stroke="currentColor"
        stroke-width="3"
        class="text-border-default"
        :class="score >= MASTERED ? 'fill-primary-muted' : 'fill-none'"
        :stroke-dasharray="score ? undefined : '2 4'"
      />
      <circle
        v-if="score"
        cx="20"
        cy="20"
        :r="R"
        fill="none"
        stroke="currentColor"
        stroke-width="3.5"
        stroke-linecap="round"
        class="mastery-arc text-primary"
        :stroke-dasharray="LEN"
        :stroke-dashoffset="LEN * (1 - score / 100)"
      />
    </svg>
    <span class="relative leading-none font-semibold tabular-nums" :style="{ fontSize: `${size * 0.28}px` }">
      {{ score || '–' }}
    </span>
    <span
      v-if="due"
      class="absolute -top-0.5 -right-0.5 size-[28%] rounded-full border-2 border-surface-elevated bg-amber-500"
    />
  </span>
</template>

<style scoped>
.mastery-arc {
  transition: stroke-dashoffset 0.7s cubic-bezier(0.2, 0.8, 0.2, 1);
}
@media (prefers-reduced-motion: reduce) {
  .mastery-arc {
    transition: none;
  }
}
</style>
