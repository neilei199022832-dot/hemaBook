<script setup lang="ts">
import { computed, ref } from 'vue'
import { useElementSize } from '@vueuse/core'
import type { QuizRun } from '@/stores/quizStats'

/** Линейный график: процент верных ответов в каждом пройденном тесте */
const props = withDefaults(defineProps<{ runs: QuizRun[]; limit?: number }>(), { limit: 30 })

const box = ref<HTMLElement>()
const { width } = useElementSize(box)

const H = 180
const PAD = { top: 14, right: 14, bottom: 26, left: 40 }

/** Последние тесты; номер — порядковый во всей истории */
const points = computed(() => {
  const all = props.runs
  const from = Math.max(0, all.length - props.limit)
  return all.slice(from).map((r, i) => ({ n: from + i + 1, run: r, pct: Math.round((r.right / r.total) * 100) }))
})

const W = computed(() => Math.max(width.value, 240))
const plotW = computed(() => W.value - PAD.left - PAD.right)
const plotH = H - PAD.top - PAD.bottom

const x = (i: number) => {
  const n = points.value.length
  return PAD.left + (n <= 1 ? plotW.value / 2 : (i / (n - 1)) * plotW.value)
}
const y = (pct: number) => PAD.top + (1 - pct / 100) * plotH

const path = computed(() => points.value.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`).join(''))
const GRID = [0, 50, 100]

/** Подписи по оси X: первый, последний и несколько между ними, без наложений */
const xTicks = computed(() => {
  const n = points.value.length
  if (!n) return []
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW.value / 56))))
  const idx = new Set<number>([0, n - 1])
  for (let i = step; i < n - 1; i += step) if (n - 1 - i >= step / 2) idx.add(i)
  return [...idx].sort((a, b) => a - b)
})

// ── Наведение: перекрестие ищет ближайший тест по X ──
const hover = ref<number | null>(null)
function onMove(e: PointerEvent) {
  const n = points.value.length
  if (!n) return
  const rect = (e.currentTarget as SVGElement).getBoundingClientRect()
  const px = ((e.clientX - rect.left) / rect.width) * W.value
  let best = 0
  for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i
  hover.value = best
}
function onKey(e: KeyboardEvent) {
  const n = points.value.length
  if (!n) return
  if (e.key === 'ArrowLeft') hover.value = Math.max(0, (hover.value ?? n) - 1)
  else if (e.key === 'ArrowRight') hover.value = Math.min(n - 1, (hover.value ?? -1) + 1)
}
const active = computed(() => (hover.value !== null ? points.value[hover.value] : null))
const last = computed(() => points.value[points.value.length - 1])

const dateFmt = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const tipLeft = computed(() => {
  if (hover.value === null) return 0
  return Math.min(Math.max(x(hover.value), 70), W.value - 70)
})
</script>

<template>
  <div ref="box" class="relative w-full">
    <p v-if="!points.length" class="text-hint py-10 text-center text-sm">
      Пройдите тест — здесь появится график результатов.
    </p>
    <template v-else>
      <svg
        :viewBox="`0 0 ${W} ${H}`"
        :width="W"
        :height="H"
        class="block max-w-full touch-none outline-none"
        role="img"
        tabindex="0"
        :aria-label="`Результаты последних тестов. Последний: ${last.pct}%`"
        @pointermove="onMove"
        @pointerdown="onMove"
        @pointerleave="hover = null"
        @blur="hover = null"
        @keydown="onKey"
      >
        <!-- Сетка и подписи оси Y -->
        <g v-for="g in GRID" :key="g">
          <line :x1="PAD.left" :x2="W - PAD.right" :y1="y(g)" :y2="y(g)" class="stroke-border-default" stroke-width="1" />
          <text :x="PAD.left - 8" :y="y(g)" dy="0.32em" text-anchor="end" class="fill-content-tertiary text-[11px]">
            {{ g }}%
          </text>
        </g>
        <!-- Подписи оси X: номер теста -->
        <text
          v-for="i in xTicks"
          :key="i"
          :x="x(i)"
          :y="H - 6"
          text-anchor="middle"
          class="fill-content-tertiary text-[11px]"
        >
          {{ points[i].n }}
        </text>

        <!-- Перекрестие -->
        <line
          v-if="active && hover !== null"
          :x1="x(hover)"
          :x2="x(hover)"
          :y1="PAD.top"
          :y2="PAD.top + plotH"
          class="stroke-content-tertiary"
          stroke-width="1"
        />

        <path :d="path" fill="none" class="stroke-primary" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        <circle
          v-for="(p, i) in points"
          :key="p.n"
          :cx="x(i)"
          :cy="y(p.pct)"
          :r="i === hover ? 5 : 4"
          class="fill-primary stroke-surface-elevated"
          stroke-width="2"
        />
      </svg>

      <!-- Подсказка -->
      <div
        v-if="active"
        class="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border border-border-default bg-surface-elevated px-2.5 py-1.5 text-xs shadow-sm"
        :style="{ left: `${tipLeft}px` }"
      >
        <div class="text-sm font-semibold">{{ active.pct }}% · {{ active.run.right }} из {{ active.run.total }}</div>
        <div class="text-hint">Тест {{ active.n }} · {{ dateFmt.format(active.run.at) }}</div>
      </div>
    </template>
  </div>
</template>
