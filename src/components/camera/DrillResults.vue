<script setup lang="ts">
import { Check as CheckIcon, CircleX } from 'lucide-vue-next'
import type { DrillState } from '@/camera/useDrill'

/** Итог тренировки по командам */
defineProps<{ drill: DrillState; score: number }>()
</script>

<template>
  <section class="card flex flex-col gap-3 p-4">
    <h2 class="text-xl font-semibold">
      Тренировка · верно {{ score }} из {{ drill.phase === 'done' ? drill.queue.length : drill.results.length }}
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
</template>
