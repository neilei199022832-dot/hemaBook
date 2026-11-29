<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ArrowRight } from 'lucide-vue-next'
import { RouteName } from '@/models/RouteName'
import { computed } from 'vue'
import { useHemaStore } from '@/stores/hema'
import { kindLabels, kindOrder } from '@/utils/labels'
import TermCard from '@/components/TermCard.vue'

const store = useHemaStore()

const groups = computed(() =>
  kindOrder
    .map((kind) => ({ kind, title: kindLabels[kind], items: store.techniquesByKind(kind) }))
    .filter((g) => g.items.length)
)
</script>

<template>
  <div class="flex flex-col gap-10">
    <header class="flex flex-col gap-4">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Техника</h1>
      <p class="text-muted max-w-2xl">
        Удары, уколы, срезы, защиты и действия в связке. В немецкой школе защита — это тоже удар,
        поэтому разделы тесно связаны.
      </p>
      <nav class="flex flex-wrap gap-2">
        <a
          v-for="g in groups"
          :key="g.kind"
          :href="`#${g.kind}`"
          class="rounded-full border border-border-default px-3 py-1 text-sm transition-colors hover:border-border-focus hover:text-primary"
        >
          {{ g.title }}
        </a>
      </nav>
      <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <RouterLink :to="{ name: RouteName.ComparePage }" class="inline-flex items-center gap-1 text-primary hover:underline">
          Сравнение со школой Фиоре <ArrowRight class="size-3.5" />
        </RouterLink>
        <RouterLink :to="{ name: RouteName.QuizPage }" class="inline-flex items-center gap-1 text-primary hover:underline">
          Проверить себя <ArrowRight class="size-3.5" />
        </RouterLink>
      </div>
    </header>

    <section v-for="g in groups" :id="g.kind" :key="g.kind" class="flex scroll-mt-4 flex-col gap-4">
      <h2 class="text-xl font-semibold">{{ g.title }}</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <TermCard v-for="t in g.items" :key="t.id" :term="t" />
      </div>
    </section>

    <p v-if="!groups.length" class="text-hint">Для выбранной традиции техника ещё не добавлена.</p>
  </div>
</template>
