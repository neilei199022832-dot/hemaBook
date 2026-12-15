<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { GraduationCap } from 'lucide-vue-next'
import { RouteName } from '@/models/RouteName'
import { MASTERED, READ_CAP, masteryLabel, useMasteryStore } from '@/stores/mastery'
import { useReading } from '@/composables/useReading'
import { feedback } from '@/composables/useFeedback'
import { plural } from '@/lesson/daily'
import MasteryRing from '@/components/MasteryRing.vue'

/** Очки изучения на странице стойки или приёма; здесь же засчитывается чтение */
const props = defineProps<{ id: string }>()
const mastery = useMasteryStore()
const { credited } = useReading(() => props.id)

const score = computed(() => mastery.scoreOf(props.id))
const due = computed(() => mastery.isDue(props.id))

const gain = ref(0)
watch([() => props.id, score], ([id, now], [oldId, before]) => {
  gain.value = id === oldId && now > before ? now - before : 0
})
watch(credited, (on) => on && feedback('stamp'))

const hint = computed(() => {
  if (credited.value) return gain.value ? `Прочитано: +${gain.value}%` : 'Прочитано'
  if (due.value) return 'Пора повторить'
  const days = mastery.daysToDue(props.id)
  if (days === null) return 'Прочитайте статью или ответьте на вопросы'
  return days === 1 ? 'Повторить завтра' : `Повторить через ${days} ${plural(days, 'день', 'дня', 'дней')}`
})
const rules = `Очки растут за чтение (до ${READ_CAP}%) и верные ответы, снижаются за ошибки и долгий перерыв. Освоено — от ${MASTERED}%.`
</script>

<template>
  <div class="flex items-center gap-3 rounded-lg border border-border-default bg-surface-elevated px-3 py-2" :title="rules">
    <MasteryRing :score="score" :due="due" :size="52" />
    <div class="flex min-w-0 flex-col">
      <span class="text-sm font-semibold">{{ masteryLabel(score) }}</span>
      <span class="text-hint text-xs" aria-live="polite">{{ hint }}</span>
      <RouterLink
        :to="{ name: RouteName.QuizPage, query: { t: id } }"
        class="mt-0.5 inline-flex items-center gap-1 text-sm text-primary hover:underline"
      >
        <GraduationCap class="size-4" /> Проверить себя
      </RouterLink>
    </div>
  </div>
</template>
