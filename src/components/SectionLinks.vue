<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ChevronRight } from 'lucide-vue-next'
import type { Section } from '@/data/sections'

/** Список разделов. dense — на телефоне две колонки без пояснений: для главной, где групп несколько */
defineProps<{ sections: Section[]; dense?: boolean }>()
</script>

<template>
  <ul
    class="card grid gap-px overflow-hidden bg-border-default sm:grid-cols-2 lg:grid-cols-3"
    :class="dense ? 'grid-cols-2' : ''"
  >
    <li v-for="s in sections" :key="s.name" class="bg-surface-elevated">
      <RouterLink
        :to="{ name: s.name }"
        class="group flex h-full items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-hover"
        :class="dense ? 'max-sm:min-h-14 max-sm:gap-2 max-sm:px-3 max-sm:py-2' : ''"
      >
        <component :is="s.icon" class="size-6 shrink-0 text-primary" :class="dense ? 'max-sm:size-5' : ''" />
        <span class="flex min-w-0 flex-1 flex-col">
          <span class="font-semibold group-hover:text-primary" :class="dense ? 'max-sm:text-sm max-sm:leading-tight' : ''">{{ s.title }}</span>
          <span class="text-muted text-sm leading-snug" :class="dense ? 'max-sm:hidden' : ''">{{ s.text }}</span>
        </span>
        <ChevronRight class="size-4 shrink-0 text-content-tertiary" :class="dense ? 'max-sm:hidden' : ''" />
      </RouterLink>
    </li>
    <!-- Пустые клетки последней строки — в цвет карточки, а не линий -->
    <li v-if="sections.length % 2" class="bg-surface-elevated lg:hidden" :class="dense ? '' : 'max-sm:hidden'" aria-hidden="true" />
    <li
      v-for="n in (3 - (sections.length % 3)) % 3"
      :key="`e${n}`"
      class="hidden bg-surface-elevated lg:block"
      aria-hidden="true"
    />
  </ul>
</template>
