<script setup lang="ts">
import { computed } from 'vue'
import { Lightbulb } from 'lucide-vue-next'
import { RATING_LABEL } from '@/simulator/graph'
import type { FightOption, Rating } from '@/simulator/types'

/** Разбор хода: что вы сделали, верно ли это и что было бы лучше */
const props = defineProps<{
  move: { option: FightOption; best: FightOption[] }
  /** Подстановка имён бойцов в тексты графа */
  fill: (text: string) => string
  /** Короткий вид в шторке: одна строка и лучший ответ без пояснений */
  brief?: boolean
}>()

const RATING_CLASS: Record<Rating, string> = {
  best: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40',
  good: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/40',
  risky: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40',
  bad: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40'
}
const isBest = computed(() => props.move.best.some((b) => b.id === props.move.option.id))
</script>

<template>
  <div class="flex flex-col gap-2 text-sm">
    <div class="flex flex-wrap items-center gap-2">
      <span class="font-semibold">{{ move.option.label }}</span>
      <span class="rounded-full border px-2 py-0.5 text-xs" :class="RATING_CLASS[move.option.rating]">
        {{ RATING_LABEL[move.option.rating] }}
      </span>
      <span v-if="brief && !isBest" class="text-muted text-xs">Лучше: {{ move.best.map((b) => b.label).join(' или ') }}</span>
    </div>
    <template v-if="!brief">
      <p class="text-muted leading-relaxed">{{ fill(move.option.why) }}</p>
      <div v-if="!isBest && move.best.length" class="rounded-md bg-surface-muted p-2.5">
        <div class="mb-1 flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
          <Lightbulb class="size-4" /> Лучше было бы:
        </div>
        <div v-for="b in move.best" :key="b.id" class="mt-1">
          <span class="font-medium">{{ b.label }}</span>
          <span class="text-muted"> — {{ fill(b.why) }}</span>
        </div>
      </div>
    </template>
  </div>
</template>
