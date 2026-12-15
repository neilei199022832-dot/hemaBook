<script setup lang="ts">
import type { FrameMetrics } from '@/camera/analyze'
import type { Blade } from '@/camera/blade'
import { GUARD_INFO, type GuardKey } from '@/camera/classify'
import { angleColor } from '@/camera/draw'

/** Что модель видит прямо сейчас: стойка, клинок, наклон, углы в локтях */
defineProps<{ metrics: FrameMetrics | null; guard: GuardKey | null; blade: Blade | null }>()
</script>

<template>
  <div class="card flex flex-col gap-2 p-4 text-sm">
    <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Сейчас</h3>
    <template v-if="metrics">
      <p class="font-medium">
        {{ guard ? `Похоже на ${GUARD_INFO[guard].name} — ${GUARD_INFO[guard].hint}` : 'Между стойками' }}
      </p>
      <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt class="text-hint">Клинок</dt>
        <dd>{{ blade ? 'вижу' : 'не виден' }}</dd>
        <dt class="text-hint">Наклон</dt>
        <dd>{{ Math.round(metrics.lean) }}°</dd>
        <template v-if="metrics.side">
          <dt class="text-hint">Локти</dt>
          <dd>
            <span :style="{ color: angleColor(metrics.elbowL) }">Л {{ Math.round(metrics.elbowL) }}°</span>
            ·
            <span :style="{ color: angleColor(metrics.elbowR) }">П {{ Math.round(metrics.elbowR) }}°</span>
          </dd>
        </template>
      </dl>
      <p class="text-hint text-xs">
        Стойку называем, когда руки остановились. Если клинок смотрит прямо в камеру, его не видно — это нормально.
      </p>
    </template>
    <p v-else class="text-muted">Человек не найден — встаньте в кадр целиком.</p>
  </div>
</template>
