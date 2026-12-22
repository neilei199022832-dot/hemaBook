<script setup lang="ts">
import { computed, ref } from 'vue'

/** Столбики: минуты тренировок по дням */
const props = defineProps<{ days: { date: Date; minutes: number; count: number }[] }>()

/** Верх шкалы — круглое число не меньше самого длинного дня */
const max = computed(() => {
  const top = Math.max(...props.days.map((d) => d.minutes), 0)
  return [5, 10, 20, 30, 60, 90, 120, 180, 240, 360].find((x) => x >= top) ?? Math.ceil(top / 60) * 60
})
const active = ref<number | null>(null)
const long = new Intl.DateTimeFormat('ru-RU', { weekday: 'short', day: 'numeric', month: 'long' })
const round = (m: number) => (m > 0 && m < 1 ? '<1' : String(Math.round(m)))
const shown = computed(() => (active.value === null ? null : props.days[active.value]))
</script>

<template>
  <figure class="flex flex-col gap-1">
    <figcaption class="flex items-baseline justify-between gap-2 text-sm">
      <span class="font-semibold">Минуты по дням</span>
      <span class="text-hint tabular-nums" aria-live="polite">
        {{ shown ? `${long.format(shown.date)}: ${round(shown.minutes)} мин, тренировок ${shown.count}` : `последние ${days.length} дней` }}
      </span>
    </figcaption>
    <div class="flex gap-2">
      <div class="text-hint relative w-7 shrink-0 text-right text-[11px] tabular-nums" aria-hidden="true">
        <span class="absolute top-0 right-0 -translate-y-1/2">{{ max }}</span>
        <span class="absolute top-16 right-0 -translate-y-1/2">{{ max / 2 }}</span>
        <span class="absolute top-32 right-0 -translate-y-1/2">0</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="relative flex h-32 items-end border-b border-border-default" @pointerleave="active = null">
          <span class="absolute inset-x-0 top-0 h-px bg-border-default" />
          <span class="absolute inset-x-0 top-1/2 h-px bg-border-default" />
          <button
            v-for="(d, i) in days"
            :key="i"
            type="button"
            class="relative flex h-full flex-1 cursor-default items-end justify-center px-px outline-none"
            :aria-label="`${long.format(d.date)}: ${round(d.minutes)} мин`"
            @pointerenter="active = i"
            @focus="active = i"
            @blur="active = null"
            @click="active = i"
          >
            <span
              v-if="d.minutes"
              class="w-full max-w-6 rounded-t bg-primary transition-opacity"
              :class="active !== null && active !== i ? 'opacity-50' : ''"
              :style="{ height: `max(3px, ${(d.minutes / max) * 100}%)` }"
            />
          </button>
        </div>
        <div class="text-hint flex text-[11px] tabular-nums" aria-hidden="true">
          <span v-for="(d, i) in days" :key="i" class="flex-1 pt-1 text-center" :class="i === days.length - 1 ? 'font-semibold text-content' : ''">
            {{ d.date.getDate() }}
          </span>
        </div>
      </div>
    </div>
  </figure>
</template>
