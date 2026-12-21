<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, Compass, Quote } from 'lucide-vue-next'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import DuelArena from '@/components/DuelArena.vue'
import NotFoundView from '@/views/NotFoundView.vue'
import { LEVEL_LABEL, opponentOf } from '@/simulator/opponents'
import { characterOf } from '@/simulator/characters'
import { RouteName } from '@/models/RouteName'

const props = defineProps<{ id: string }>()
const opponent = computed(() => opponentOf(props.id))
const character = computed(() => (opponent.value ? characterOf(opponent.value.character) : undefined))
</script>

<template>
  <NotFoundView v-if="!opponent || !character" />
  <div v-else class="flex flex-col gap-6">
    <RouterLink :to="{ name: RouteName.OpponentsPage }" class="text-hint flex w-fit items-center gap-1 text-sm hover:text-primary">
      <ArrowLeft class="size-4" /> Все противники
    </RouterLink>

    <header class="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
      <OpponentAvatar :opponent="opponent" :size="128" class="self-center shadow-md sm:self-auto" />
      <div class="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <h1 class="font-serif text-3xl font-semibold">{{ opponent.name }}</h1>
          <div class="text-muted">{{ opponent.title }}</div>
        </div>
        <p class="text-sm leading-relaxed">{{ opponent.bio }}</p>
        <p class="text-muted text-sm leading-relaxed">
          <b class="text-content">{{ character.name }}, {{ LEVEL_LABEL[opponent.level].toLowerCase() }}.</b>
          {{ opponent.style }}
        </p>
        <RouterLink
          v-if="character.strategy"
          :to="{ name: RouteName.StrategyPage, query: { type: character.strategy } }"
          class="flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          <Compass class="size-4" /> Как бороться с таким противником
        </RouterLink>
      </div>
    </header>

    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Поединок</h2>
      <DuelArena :opponent="opponent" />
    </section>

    <section class="card flex flex-col gap-2 p-4">
      <h2 class="flex items-center gap-2 text-sm font-semibold"><Quote class="size-4 text-primary" /> Реплики в бою</h2>
      <ul class="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <li v-for="l in [...opponent.lines.intro, ...opponent.lines.win, ...opponent.lines.lose]" :key="l" class="text-muted italic">
          «{{ l }}»
        </li>
      </ul>
    </section>
  </div>
</template>
