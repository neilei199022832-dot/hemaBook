<script setup lang="ts">
import { ArrowLeftRight, Equal } from 'lucide-vue-next'
import { useHemaStore } from '@/stores/hema'
import { COMPARE, SIMILARITY_LABEL } from '@/data/compare'
import TermCard from '@/components/TermCard.vue'

const store = useHemaStore()
</script>

<template>
  <div class="flex flex-col gap-10">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Сравнение школ</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Немецкая школа (Лихтенауэр, Мейер) и итальянская (Фиоре де'и Либери) описывают один и тот же меч, поэтому
        многие стойки и приёмы у них совпадают по форме и назначению. Это современное сопоставление: сами мастера
        друг на друга не ссылаются. Наведите на карточку, чтобы увидеть анимацию.
      </p>
      <div class="flex flex-wrap gap-3 pt-1 text-xs">
        <span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-400">
          <Equal class="size-3.5" /> {{ SIMILARITY_LABEL.close }}
        </span>
        <span class="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-400">
          <ArrowLeftRight class="size-3.5" /> {{ SIMILARITY_LABEL.partial }}
        </span>
      </div>
    </header>

    <section v-for="g in COMPARE" :key="g.title" class="flex flex-col gap-4">
      <h2 class="text-xl font-semibold">{{ g.title }}</h2>
      <div class="hidden grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] gap-4 text-xs font-medium tracking-wider text-content-tertiary uppercase lg:grid">
        <span>Лихтенауэр / Мейер</span><span class="text-center">Что общего и в чём разница</span><span>Фиоре</span>
      </div>
      <div
        v-for="r in g.rows"
        :key="r.german + r.fiore"
        class="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-4"
      >
        <TermCard v-if="store.getTerm(r.german)" :term="store.getTerm(r.german)!" />
        <div class="card order-last flex flex-col gap-2 p-4 sm:col-span-2 lg:order-none lg:col-span-1">
          <span
            class="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs"
            :class="
              r.similarity === 'close'
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
            "
          >
            <component :is="r.similarity === 'close' ? Equal : ArrowLeftRight" class="size-3.5" />
            {{ SIMILARITY_LABEL[r.similarity] }}
          </span>
          <p class="text-sm"><span class="font-medium">Общее: </span>{{ r.common }}</p>
          <p class="text-sm text-content-secondary"><span class="font-medium text-content">Разница: </span>{{ r.diff }}</p>
        </div>
        <TermCard v-if="store.getTerm(r.fiore)" :term="store.getTerm(r.fiore)!" />
      </div>
    </section>
  </div>
</template>
