<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, ChevronDown, Compass } from 'lucide-vue-next'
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
  <div v-else class="flex flex-col gap-4">
    <RouterLink :to="{ name: RouteName.OpponentsPage }" class="tap text-hint flex w-fit items-center gap-1 text-sm hover:text-primary">
      <ArrowLeft class="size-4" /> Все противники
    </RouterLink>

    <DuelArena :opponent="opponent" heading>
      <!-- Кто это — свёрнуто: главное на странице — начать бой -->
      <template #about>
        <details class="card group">
          <summary class="tap flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm [&::-webkit-details-marker]:hidden">
            <span class="min-w-0 flex-1 truncate">
              <b>{{ character.name }}, {{ LEVEL_LABEL[opponent.level].toLowerCase() }}.</b>{{ ' ' }}
              <span class="text-muted">{{ opponent.style }}</span>
            </span>
            <span class="text-hint shrink-0">О противнике</span>
            <ChevronDown class="size-4 shrink-0 text-content-tertiary transition-transform group-open:rotate-180" />
          </summary>
          <div class="flex flex-col gap-3 border-t border-border-default p-4 sm:flex-row sm:items-center">
            <OpponentAvatar :opponent="opponent" :size="128" class="self-center shadow-md sm:self-auto" />
            <div class="flex min-w-0 flex-1 flex-col gap-2 text-sm leading-relaxed">
              <p>{{ opponent.bio }}</p>
              <p class="text-muted">{{ opponent.style }}</p>
              <RouterLink
                v-if="character.strategy"
                :to="{ name: RouteName.StrategyPage, query: { type: character.strategy } }"
                class="tap flex w-fit items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <Compass class="size-4" /> Как бороться с таким противником
              </RouterLink>
            </div>
          </div>
        </details>
      </template>
    </DuelArena>
  </div>
</template>
