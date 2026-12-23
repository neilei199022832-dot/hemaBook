<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight, Medal } from 'lucide-vue-next'
import InstallCard from '@/components/InstallCard.vue'
import MasterySummary from '@/components/MasterySummary.vue'
import SectionLinks from '@/components/SectionLinks.vue'
import TodayBlock from '@/components/TodayBlock.vue'
import { GROUPS } from '@/data/sections'
import { RANKS } from '@/path/ranks'
import { RouteName } from '@/models/RouteName'
import { usePathStore } from '@/stores/path'

const path = usePathStore()
</script>

<template>
  <div class="flex flex-col gap-8 sm:gap-10">
    <section class="flex flex-col gap-2 sm:pt-4">
      <h1 class="font-serif text-3xl font-semibold sm:text-5xl">Искусство длинного меча</h1>
      <p class="text-muted max-w-2xl leading-relaxed">
        Интерактивный учебник по немецкой традиции Лихтенауэра и итальянской школе Фиоре.
      </p>
    </section>

    <TodayBlock />

    <section class="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-5">
      <RouterLink :to="{ name: RouteName.PathPage }" class="group flex min-w-0 flex-1 items-center gap-4">
        <span class="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-muted text-primary">
          <Medal class="size-6" />
        </span>
        <span class="flex min-w-0 flex-col">
          <span class="text-hint text-xs font-medium tracking-wider uppercase">Прогресс</span>
          <span class="font-serif text-xl font-semibold group-hover:text-primary">{{ path.title }}</span>
          <span class="text-muted flex items-center gap-1 text-sm">
            {{ path.next ? `Следующая ступень — ${path.next.title.toLowerCase()}` : `Все ступени пройдены: ${RANKS.length}` }}
            <ArrowRight class="size-3.5" />
          </span>
        </span>
      </RouterLink>
      <MasterySummary class="w-full sm:max-w-56 lg:max-w-sm" :review-link="false" />
    </section>

    <section v-for="g in GROUPS" :key="g.id" class="flex flex-col gap-3">
      <h2 class="font-serif text-2xl font-semibold">{{ g.verb }}</h2>
      <SectionLinks :sections="g.sections" dense />
    </section>

    <InstallCard />
  </div>
</template>
