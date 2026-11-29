<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight } from 'lucide-vue-next'
import { RouteName } from '@/models/RouteName'
import { computed } from 'vue'
import { useHemaStore } from '@/stores/hema'
import TermCard from '@/components/TermCard.vue'

const store = useHemaStore()

const isFiore = (g: { tradition: string[] }) => g.tradition.length === 1 && g.tradition[0] === 'fiore'
const groups = computed(() => [
  { title: 'Четыре основные стойки', items: store.visibleGuards.filter((g) => g.primary) },
  {
    title: 'Дополнительные стойки',
    items: store.visibleGuards.filter((g) => !g.primary && !isFiore(g) && g.id !== 'neutral')
  },
  { title: 'Стойки Фиоре (poste)', items: store.visibleGuards.filter(isFiore) },
  { title: 'Учебная позиция', items: store.visibleGuards.filter((g) => g.id === 'neutral') }
])
</script>

<template>
  <div class="flex flex-col gap-10">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Стойки</h1>
      <p class="text-muted max-w-2xl">
        Leger — положения, из которых фехтовальщик угрожает и атакует. Лихтенауэр называет четыре
        основные стойки, остальные — их вариации и дополнения поздних мастеров. У Фиоре де'и Либери
        двенадцать стоек (poste) меча в двух руках.
      </p>
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <RouterLink :to="{ name: RouteName.ComparePage }" class="inline-flex items-center gap-1 text-primary hover:underline">
          Сравнение со школой Фиоре <ArrowRight class="size-3.5" />
        </RouterLink>
        <RouterLink :to="{ name: RouteName.QuizPage }" class="inline-flex items-center gap-1 text-primary hover:underline">
          Проверить себя <ArrowRight class="size-3.5" />
        </RouterLink>
      </div>
    </header>

    <template v-for="group in groups" :key="group.title">
      <section v-if="group.items.length" class="flex flex-col gap-4">
        <h2 class="text-xl font-semibold">{{ group.title }}</h2>
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <TermCard v-for="g in group.items" :key="g.id" :term="g" />
        </div>
      </section>
    </template>

    <p v-if="!store.visibleGuards.length" class="text-hint">
      Для выбранной традиции стойки ещё не добавлены.
    </p>
  </div>
</template>
