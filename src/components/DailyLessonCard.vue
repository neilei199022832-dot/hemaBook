<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, Check, Flame, ScrollText } from 'lucide-vue-next'
import { useHemaStore } from '@/stores/hema'
import { LESSON_STEPS, useLessonStore } from '@/stores/lesson'
import { RouteName } from '@/models/RouteName'
import { plural } from '@/lesson/daily'

/** Карточка «Урок дня» на главной: тема дня, шаг и серия */
const hema = useHemaStore()
const ls = useLessonStore()
ls.ensureToday()

const guard = computed(() => (ls.lesson ? hema.getTerm(ls.lesson.guard) : undefined))
const attacks = computed(() =>
  (ls.lesson?.attacks ?? []).map((id) => hema.getTerm(id)?.name.original).filter(Boolean).join(', ')
)
const STEPS = LESSON_STEPS.length - 1
const status = computed(() =>
  ls.lessonDone ? 'Пройден' : ls.step === 0 ? 'Не начат' : `Шаг ${Math.min(ls.step + 1, STEPS)} из ${STEPS}`
)
</script>

<template>
  <RouterLink
    v-if="guard"
    v-reveal
    :to="{ name: RouteName.LessonPage }"
    class="card card-hover group flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:gap-6"
  >
    <div class="flex min-w-0 items-center gap-4 sm:flex-1">
      <span
        class="flex size-14 shrink-0 items-center justify-center rounded-full"
        :class="ls.lessonDone ? 'lesson-seal' : 'bg-primary-muted text-primary'"
      >
        <Check v-if="ls.lessonDone" class="size-7" />
        <ScrollText v-else class="size-7" />
      </span>
      <div class="flex min-w-0 flex-col gap-0.5">
        <span class="text-hint text-xs font-medium tracking-wider uppercase">Урок дня · {{ status }}</span>
        <span class="font-serif text-2xl font-semibold group-hover:text-primary">{{ guard.name.original }}</span>
        <span class="text-muted truncate text-sm">{{ attacks }}</span>
      </div>
    </div>
    <div class="flex items-center justify-between gap-4 sm:justify-end">
      <span
        class="flex items-center gap-1.5 text-sm font-semibold"
        :class="ls.streak ? 'lesson-flame text-primary' : 'text-content-tertiary'"
        :title="`Рекорд — ${ls.bestStreak}`"
      >
        <Flame class="size-5" /> {{ ls.streak }} {{ plural(ls.streak, 'день', 'дня', 'дней') }}
      </span>
      <span class="btn btn-primary">
        {{ ls.lessonDone ? 'Итог' : ls.step ? 'Продолжить' : 'Начать' }}
        <ArrowRight class="size-4 transition-transform group-hover:translate-x-1" />
      </span>
    </div>
  </RouterLink>
</template>
