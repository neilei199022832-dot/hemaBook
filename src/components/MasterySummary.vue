<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { TransitionPresets, useTransition } from '@vueuse/core'
import { RouterLink } from 'vue-router'
import { GraduationCap, Map as MapIcon } from 'lucide-vue-next'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import { useMasteryStore } from '@/stores/mastery'

/** Общий прогресс по выбранной школе: средний процент, освоенные темы и повторение на сегодня */
withDefaults(defineProps<{ mapLink?: boolean; reviewLink?: boolean }>(), { mapLink: true, reviewLink: true })

const store = useHemaStore()
const mastery = useMasteryStore()
const ids = computed(() => [...store.visibleGuards, ...store.visibleTechniques].map((t) => t.id))
const average = computed(() =>
  ids.value.length ? ids.value.reduce((s, id) => s + mastery.scoreOf(id), 0) / ids.value.length : 0
)
const mastered = computed(() => ids.value.filter(mastery.isMastered).length)
const due = computed(() => ids.value.filter(mastery.isDue).length)

/** Полоса «дорастает» при открытии: стартует с нуля */
const started = ref(false)
onMounted(() => requestAnimationFrame(() => (started.value = true)))
const shown = useTransition(() => (started.value ? average.value : 0), {
  duration: 900,
  transition: TransitionPresets.easeOutCubic
})
</script>

<template>
  <div class="flex max-w-md flex-col gap-3">
    <div class="flex flex-col gap-1.5">
      <div class="text-hint flex justify-between gap-3 text-sm">
        <span>Изучено {{ Math.round(shown) }}%</span>
        <span class="tabular-nums">освоено {{ mastered }} из {{ ids.length }}</span>
      </div>
      <div class="h-2 overflow-hidden rounded-full bg-surface-muted">
        <div class="h-full rounded-full bg-primary" :style="{ width: `${shown}%` }" />
      </div>
    </div>
    <div v-if="(due && reviewLink) || mapLink" class="flex flex-wrap gap-2">
      <RouterLink v-if="due && reviewLink" :to="{ name: RouteName.QuizPage, query: { review: '1' } }" class="btn btn-primary">
        <GraduationCap class="size-4" /> Повторить сегодня: {{ due }}
      </RouterLink>
      <RouterLink v-if="mapLink" :to="{ name: RouteName.MasteryPage }" class="btn btn-ghost border border-border-default">
        <MapIcon class="size-4" /> Карта мастерства
      </RouterLink>
    </div>
  </div>
</template>
