<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { Check, Lock, Swords, Trophy } from 'lucide-vue-next'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import { RouteName } from '@/models/RouteName'
import { characterOf } from '@/simulator/characters'
import { LEVEL_LABEL } from '@/simulator/opponents'
import { LADDER, MAX_DOUBLES, TARGET, matchOutcome, useLadderStore } from '@/stores/ladder'

/** Турнирная лестница: от первого противника к мастеру */
const ladder = useLadderStore()
const rungs = computed(() =>
  LADDER.map((o, i) => ({
    o,
    n: i + 1,
    beaten: ladder.beaten[o.id],
    open: ladder.isOpen(o.id),
    now: ladder.current?.id === o.id,
    match: ladder.match?.id === o.id && !matchOutcome(ladder.match) && ladder.match.me + ladder.match.opp + ladder.match.doubles ? ladder.match : null
  }))
)
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Турнирная лестница</h1>
      <p class="text-muted text-sm sm:text-base">
        Противники открываются по очереди. Бой идёт до {{ TARGET }} попаданий и без подсказок. Обоюдное попадание очков не
        даёт никому, а {{ MAX_DOUBLES }} таких — поражение.
      </p>
      <p v-if="!ladder.current" class="flex items-center gap-2 font-semibold text-primary"><Trophy class="size-5" /> Лестница пройдена</p>
    </header>

    <ol class="flex flex-col gap-2">
      <li v-for="r in rungs" :key="r.o.id">
        <component
          :is="r.open ? RouterLink : 'div'"
          :to="r.open ? { name: RouteName.MatchPage, params: { id: r.o.id } } : undefined"
          class="card flex items-center gap-3 p-3"
          :class="[r.open ? 'card-hover group' : 'opacity-60', r.now ? 'border-primary' : '']"
        >
          <span class="text-hint w-5 shrink-0 text-center text-sm tabular-nums">{{ r.n }}</span>
          <OpponentAvatar :opponent="r.o" :size="52" :class="r.open ? '' : 'grayscale'" />
          <span class="flex min-w-0 flex-1 flex-col">
            <span class="font-serif text-lg leading-tight font-semibold group-hover:text-primary">{{ r.o.name }}</span>
            <span class="text-muted text-sm">{{ characterOf(r.o.character).name }} · {{ LEVEL_LABEL[r.o.level].toLowerCase() }}</span>
          </span>
          <span v-if="r.match" class="text-sm font-semibold tabular-nums">{{ r.match.me }}:{{ r.match.opp }}</span>
          <span v-if="r.beaten" class="flex items-center gap-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">
            <Check class="size-4" /> {{ r.beaten.me }}:{{ r.beaten.opp }}
          </span>
          <Lock v-else-if="!r.open" class="size-4 text-content-tertiary" aria-label="Закрыт: сначала победите предыдущего" />
          <Swords v-else class="size-5 text-primary" />
        </component>
      </li>
    </ol>
    <p class="text-hint text-sm">
      Просто попробовать любого противника можно в разделе
      <RouterLink :to="{ name: RouteName.OpponentsPage }" class="text-primary hover:underline">«Противники»</RouterLink>.
    </p>
  </div>
</template>
