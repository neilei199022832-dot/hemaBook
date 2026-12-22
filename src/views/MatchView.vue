<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, ArrowRight, Lock, RotateCcw, Trophy } from 'lucide-vue-next'
import DuelArena from '@/components/DuelArena.vue'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import { feedback } from '@/composables/useFeedback'
import { RouteName } from '@/models/RouteName'
import { opponentOf } from '@/simulator/opponents'
import type { DuelResult } from '@/stores/opponents'
import { LADDER, MAX_DOUBLES, TARGET, matchOutcome, useLadderStore } from '@/stores/ladder'

/** Бой лестницы: схватки до нескольких попаданий */
const props = defineProps<{ id: string }>()
const ladder = useLadderStore()
const opponent = opponentOf(props.id)
const open = computed(() => ladder.isOpen(props.id))
if (opponent && open.value) ladder.open(props.id)

const match = computed(() => (ladder.match?.id === props.id ? ladder.match : null))
const outcome = computed(() => (match.value ? matchOutcome(match.value) : null))
/** Итог боя — после того, как рассмотрели последнюю схватку */
const closed = ref(false)
const nextUp = computed(() => LADDER[LADDER.findIndex((o) => o.id === props.id) + 1])

const top = () => document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
const record = (r: DuelResult) => ladder.record(r)
function goOn(next: () => void) {
  if (outcome.value) {
    closed.value = true
    if (outcome.value === 'win') feedback('stamp')
  } else next()
  top()
}
function again() {
  ladder.restart(props.id)
  closed.value = false
  top()
}
</script>

<template>
  <NotFoundView v-if="!opponent" />
  <div v-else class="flex flex-col gap-4">
    <RouterLink :to="{ name: RouteName.TournamentPage }" class="tap text-hint flex w-fit items-center gap-1 text-sm hover:text-primary">
      <ArrowLeft class="size-4" /> Лестница
    </RouterLink>

    <div v-if="!open || !match" class="card flex flex-col items-center gap-3 p-6 text-center">
      <Lock class="size-8 text-content-tertiary" />
      <h1 class="font-serif text-2xl font-semibold">{{ opponent.name }} пока закрыт</h1>
      <p class="plain text-muted text-sm">Сначала победите тех, кто ниже по лестнице.</p>
      <RouterLink :to="{ name: RouteName.TournamentPage }" class="btn btn-primary">К лестнице</RouterLink>
    </div>

    <template v-else>
      <!-- Счёт -->
      <div class="card flex items-center justify-center gap-4 px-4 py-2" aria-label="Счёт боя">
        <span class="flex-1 text-right font-medium">Вы</span>
        <span class="font-serif text-3xl font-semibold tabular-nums">{{ match.me }} : {{ match.opp }}</span>
        <span class="min-w-0 flex-1 truncate font-medium">{{ opponent.name }}</span>
      </div>
      <p class="text-hint -mt-2 text-center text-xs">
        До {{ TARGET }} попаданий · обоюдных {{ match.doubles }} из {{ MAX_DOUBLES }}
      </p>

      <section v-if="outcome && closed" class="card flex flex-col items-center gap-3 p-6 text-center">
        <OpponentAvatar :opponent="opponent" :size="96" />
        <h1 class="font-serif text-2xl font-semibold">{{ outcome === 'win' ? `${opponent.name}: победа` : 'Бой проигран' }}</h1>
        <p class="plain text-muted text-sm">
          <template v-if="outcome === 'win'">{{ nextUp ? `Открыт следующий противник: ${nextUp.name}.` : 'Это была последняя ступень лестницы.' }}</template>
          <template v-else-if="match.doubles >= MAX_DOUBLES">{{ MAX_DOUBLES }} обоюдных попадания: в бою острым мечом это смерть обоих.</template>
          <template v-else>Приёмы, которых не хватило, уже ждут в повторении.</template>
        </p>
        <div class="flex flex-wrap justify-center gap-2">
          <button class="btn btn-ghost border border-border-default" @click="again"><RotateCcw class="size-4" /> Ещё раз</button>
          <RouterLink v-if="outcome === 'win' && nextUp" :to="{ name: RouteName.MatchPage, params: { id: nextUp.id } }" class="btn btn-primary">
            Дальше: {{ nextUp.name }} <ArrowRight class="size-4" />
          </RouterLink>
          <RouterLink v-else-if="outcome === 'win'" :to="{ name: RouteName.TournamentPage }" class="btn btn-primary">
            <Trophy class="size-4" /> К лестнице
          </RouterLink>
          <RouterLink v-else :to="{ name: RouteName.QuizPage, query: { review: '1' } }" class="btn btn-primary">Повторить приёмы</RouterLink>
        </div>
      </section>

      <DuelArena v-else :opponent="opponent" ranked heading @finished="record">
        <template #after="{ next }">
          <button class="btn btn-primary w-full" @click="goOn(next)">
            {{ outcome ? 'К итогу боя' : 'Следующая схватка' }} <ArrowRight class="size-4" />
          </button>
        </template>
      </DuelArena>
    </template>
  </div>
</template>
