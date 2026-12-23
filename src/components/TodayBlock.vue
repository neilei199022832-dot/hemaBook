<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, Check, GraduationCap, Swords } from 'lucide-vue-next'
import DailyLessonCard from '@/components/DailyLessonCard.vue'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import { plural } from '@/lesson/daily'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import { useJournalStore } from '@/stores/journal'
import { LADDER, TARGET, matchOutcome, useLadderStore } from '@/stores/ladder'
import { useMasteryStore } from '@/stores/mastery'

/** «Сегодня»: три дела на день — урок, повторение и бой */
const hema = useHemaStore()
const mastery = useMasteryStore()
const ladder = useLadderStore()
const journal = useJournalStore()

const due = computed(() =>
  [...hema.visibleGuards, ...hema.visibleTechniques].filter((t) => mastery.isDue(t.id)).map((t) => t.name.original)
)
/** Соперник: следующий в лестнице, а когда она пройдена — последний */
const opponent = computed(() => ladder.current ?? LADDER[LADDER.length - 1])
const match = computed(() => (ladder.match?.id === opponent.value.id && !matchOutcome(ladder.match) ? ladder.match : null))
const foughtToday = computed(() => journal.days(1)[0].list.some((e) => e.kind === 'duel'))
</script>

<template>
  <section class="flex flex-col gap-3" aria-labelledby="today-title">
    <h2 id="today-title" class="font-serif text-2xl font-semibold">Сегодня</h2>
    <DailyLessonCard />
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <RouterLink
        :to="due.length ? { name: RouteName.QuizPage, query: { review: '1' } } : { name: RouteName.QuizPage }"
        class="card card-hover group flex items-center gap-4 p-4"
      >
        <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-muted text-primary">
          <GraduationCap v-if="due.length" class="size-6" />
          <Check v-else class="size-6" />
        </span>
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="font-semibold group-hover:text-primary">
            {{ due.length ? `Повторить ${due.length} ${plural(due.length, 'тему', 'темы', 'тем')}` : 'Повторять нечего' }}
          </span>
          <span class="text-muted truncate text-sm">{{ due.length ? due.join(', ') : 'Можно пройти обычный тест' }}</span>
        </span>
        <ArrowRight class="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
      </RouterLink>
      <RouterLink :to="{ name: RouteName.MatchPage, params: { id: opponent.id } }" class="card card-hover group flex items-center gap-4 p-4">
        <OpponentAvatar :opponent="opponent" :size="48" />
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="flex items-center gap-1.5 font-semibold group-hover:text-primary">
            <Check v-if="foughtToday" class="size-4 text-primary" /> Бой: {{ opponent.name }}
          </span>
          <span class="text-muted truncate text-sm">
            {{ match ? `Счёт ${match.me}:${match.opp}, до ${TARGET}` : `Лестница: побеждено ${ladder.done} из ${LADDER.length}` }}
          </span>
        </span>
        <Swords class="size-4 shrink-0 text-primary" />
      </RouterLink>
    </div>
  </section>
</template>
