<script setup lang="ts">
import { computed, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { BookOpen, ExternalLink } from 'lucide-vue-next'
import { GRIPS } from '@/data/grips'
import { useHemaStore } from '@/stores/hema'
import GripIllustration from '@/components/GripIllustration.vue'
import TermChip from '@/components/TermChip.vue'

const hema = useHemaStore()
const route = useRoute()

/** Какие стойки и приёмы используют хват (основной и как вариант) */
const usage = computed(() => {
  const all = [...hema.allGuards, ...hema.allTechniques]
  return Object.fromEntries(
    GRIPS.map((g) => [
      g.id,
      {
        primary: all.filter((t) => t.grips?.[0]?.id === g.id).map((t) => t.id),
        alt: all.filter((t) => t.grips?.slice(1).some((u) => u.id === g.id)).map((t) => t.id)
      }
    ])
  )
})

onMounted(async () => {
  await nextTick()
  if (route.hash) document.querySelector(route.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
})
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Хваты</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Как держать меч. Почти всё в немецкой школе делается обычным хватом двумя руками, но
        удары коротким лезвием, дальние уколы, борьба и бой в доспехах требуют других. На странице
        каждого приёма указано, каким хватом он выполняется.
      </p>
    </header>

    <section
      v-for="g in GRIPS"
      :id="g.id"
      :key="g.id"
      v-reveal
      class="card grid scroll-mt-4 gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,380px)_1fr]"
    >
      <div class="flex flex-col gap-2">
        <div class="rounded-lg bg-white p-2">
          <GripIllustration :grip="g.id" />
        </div>
        <span
          class="w-fit rounded-md px-2 py-0.5 text-xs"
          :class="g.basis === 'treatise' ? 'bg-primary-muted text-primary' : 'bg-surface-muted text-content-secondary'"
        >
          {{ g.basis === 'treatise' ? 'Описан в трактатах' : 'Современная интерпретация' }}
        </span>
      </div>

      <div class="flex flex-col gap-3">
        <div>
          <h2 class="font-serif text-2xl font-semibold">{{ g.name.original }}</h2>
          <div class="text-muted">{{ g.name.ru }}</div>
        </div>
        <p v-for="(p, i) in g.description" :key="i" class="leading-relaxed">{{ p }}</p>
        <p class="text-sm"><span class="text-hint">Когда:</span> {{ g.usage }}</p>
        <ul class="list-disc space-y-1 pl-5 text-sm text-content-secondary">
          <li v-for="(k, i) in g.keyPoints" :key="i">{{ k }}</li>
        </ul>

        <div v-if="usage[g.id].primary.length || usage[g.id].alt.length" class="flex flex-col gap-2 pt-1">
          <div v-if="usage[g.id].primary.length" class="flex flex-wrap items-center gap-2">
            <span class="text-hint text-xs uppercase tracking-wider">Основной хват в</span>
            <TermChip v-for="id in usage[g.id].primary" :id="id" :key="id" />
          </div>
          <div v-if="usage[g.id].alt.length" class="flex flex-wrap items-center gap-2">
            <span class="text-hint text-xs uppercase tracking-wider">Как вариант</span>
            <TermChip v-for="id in usage[g.id].alt" :id="id" :key="id" />
          </div>
        </div>

        <div v-if="g.sources.length" class="flex flex-col gap-1 pt-1 text-sm">
          <a
            v-for="s in g.sources"
            :key="s.treatise"
            :href="s.url"
            target="_blank"
            rel="noopener"
            class="text-hint inline-flex w-fit items-start gap-1.5 hover:text-primary"
          >
            <BookOpen class="mt-0.5 size-4 shrink-0" />
            <span>{{ s.treatise }}<template v-if="s.folio"> · {{ s.folio }}</template></span>
            <ExternalLink class="mt-0.5 size-3.5 shrink-0" />
          </a>
        </div>
      </div>
    </section>
  </div>
</template>
