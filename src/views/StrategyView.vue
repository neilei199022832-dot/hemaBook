<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { BookOpen, CircleCheck, CircleX, ExternalLink, Eye, Gamepad2, ListOrdered, Target, Lightbulb } from 'lucide-vue-next'
import { PRINCIPLES, STRATEGIES } from '@/data/strategy'
import { PRESETS, type ComboPreset } from '@/combos/presets'
import { scenes } from '@/fencing/scenes'
import { isGuard } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import FencingScene from '@/components/FencingScene.vue'
import TermChip from '@/components/TermChip.vue'

const hema = useHemaStore()
const route = useRoute()
const router = useRouter()

/** Выбранный тип противника хранится в адресе: ?type=feinter — можно поделиться */
const current = computed(
  () => STRATEGIES.find((s) => s.id === route.query.type) ?? STRATEGIES[0]
)
const pick = (id: string) => router.replace({ query: { type: id } })

const example = computed(() => hema.getTerm(current.value.example))
const exampleLink = computed(() =>
  example.value
    ? { name: isGuard(example.value) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: example.value.id } }
    : undefined
)
const combos = computed(() =>
  current.value.combos.map((id) => PRESETS.find((p) => p.id === id)).filter((p): p is ComboPreset => !!p)
)
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Стратегия</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Как вести бой против разных противников. Это современный разбор, собранный из принципов трактатов —
        «до» и «после», момента Indes, чувства связки — и практики HEMA. У каждого типа — признаки, главная
        мысль, план, ошибки и приёмы учебника, которые для этого нужны.
      </p>
    </header>

    <!-- Общие принципы -->
    <section class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <div v-for="p in PRINCIPLES" :key="p.title" v-reveal class="card flex flex-col gap-1.5 p-4">
        <h2 class="flex items-center gap-1.5 text-sm font-semibold">
          <Lightbulb class="size-4 shrink-0 text-primary" /> {{ p.title }}
        </h2>
        <p class="text-muted text-sm leading-relaxed">{{ p.text }}</p>
      </div>
    </section>

    <!-- Выбор противника -->
    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Против кого</h2>
      <div class="flex flex-wrap gap-2" role="tablist">
        <button
          v-for="s in STRATEGIES"
          :key="s.id"
          role="tab"
          :aria-selected="current.id === s.id"
          class="tap cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors"
          :class="current.id === s.id ? 'border-transparent bg-primary text-white' : 'border-border-default hover:border-border-focus hover:text-primary'"
          :title="s.title"
          @click="pick(s.id)"
        >
          {{ s.short }}
        </button>
      </div>
    </section>

    <article :key="current.id" class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
      <div class="flex flex-col gap-5">
        <div class="flex flex-col gap-2">
          <h2 class="font-serif text-2xl font-semibold sm:text-3xl">{{ current.title }}</h2>
          <p class="text-muted italic">{{ current.portrait }}</p>
        </div>

        <section class="flex flex-col gap-2">
          <h3 class="flex items-center gap-2 font-semibold"><Eye class="size-4 text-primary" /> Как узнать</h3>
          <ul class="list-disc space-y-1 pl-5 text-sm text-content-secondary">
            <li v-for="(x, i) in current.signs" :key="i">{{ x }}</li>
          </ul>
        </section>

        <section class="card flex flex-col gap-2 border-l-4 border-l-primary p-4">
          <h3 class="flex items-center gap-2 font-semibold"><Target class="size-4 text-primary" /> Главная мысль</h3>
          <p class="text-sm leading-relaxed">{{ current.idea }}</p>
        </section>

        <section class="flex flex-col gap-2">
          <h3 class="flex items-center gap-2 font-semibold"><CircleCheck class="size-4 text-emerald-600 dark:text-emerald-400" /> План</h3>
          <ol class="flex flex-col gap-1.5">
            <li v-for="(x, i) in current.plan" :key="i" class="flex gap-3 text-sm">
              <span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-muted text-xs font-semibold text-primary">
                {{ i + 1 }}
              </span>
              <span class="pt-0.5">{{ x }}</span>
            </li>
          </ol>
        </section>

        <section class="flex flex-col gap-2">
          <h3 class="flex items-center gap-2 font-semibold"><CircleX class="size-4 text-red-600 dark:text-red-400" /> Чего не делать</h3>
          <ul class="flex flex-col gap-1">
            <li v-for="(x, i) in current.avoid" :key="i" class="flex gap-2 text-sm text-content-secondary">
              <CircleX class="mt-0.5 size-3.5 shrink-0 text-red-500" /> {{ x }}
            </li>
          </ul>
        </section>
      </div>

      <aside class="flex flex-col gap-4">
        <!-- Ключевой приём с анимацией -->
        <div v-if="example && scenes[example.id]" class="card flex flex-col gap-2 p-3">
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-hint text-xs font-medium tracking-wider uppercase">Ключевой приём</span>
            <RouterLink v-if="exampleLink" :to="exampleLink" class="text-sm font-medium text-primary hover:underline">
              {{ example.name.original }}
            </RouterLink>
          </div>
          <FencingScene :key="example.id" :scene="scenes[example.id]" />
        </div>

        <RouterLink
          :to="{ name: RouteName.SimulatorPage, query: { vs: current.id } }"
          class="card card-hover flex items-center gap-3 p-4"
        >
          <Gamepad2 class="size-5 shrink-0 text-primary" />
          <span class="flex flex-col">
            <span class="text-sm font-semibold">Попробовать в эмуляторе</span>
            <span class="text-hint text-xs">Синий будет вести себя как этот противник</span>
          </span>
        </RouterLink>

        <section class="card flex flex-col gap-3 p-4">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Приёмы</h3>
          <div class="flex flex-wrap gap-2">
            <TermChip v-for="id in current.techniques" :key="id" :id="id" />
          </div>
        </section>

        <section v-if="combos.length" class="card flex flex-col gap-2 p-4">
          <h3 class="text-hint flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase">
            <ListOrdered class="size-4" /> Связки
          </h3>
          <RouterLink
            v-for="c in combos"
            :key="c.id"
            :to="{ name: RouteName.CombosPage, query: { start: c.startGuard, steps: c.steps.join(',') } }"
            class="rounded-md px-2 py-1.5 text-sm hover:bg-surface-hover"
          >
            <span class="font-medium">{{ c.title }}</span>
            <span class="text-hint block text-xs">{{ c.summary }}</span>
          </RouterLink>
        </section>

        <section class="card flex flex-col gap-2 p-4">
          <h3 class="text-hint flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase">
            <BookOpen class="size-4" /> На чём основано
          </h3>
          <ul class="space-y-1 text-sm text-content-secondary">
            <li v-for="s in current.sources" :key="s.url">
              <a
                :href="s.url"
                target="_blank"
                rel="noopener"
                class="inline-flex items-start gap-1.5 underline decoration-border-default underline-offset-2 hover:text-primary"
              >
                {{ s.treatise }}<ExternalLink class="mt-0.5 size-3.5 shrink-0" />
              </a>
              <span v-if="s.folio" class="text-hint">, {{ s.folio }}</span>
            </li>
          </ul>
          <p class="text-hint text-xs">Сам разбор по типам противника — современный, трактаты дают принципы.</p>
        </section>
      </aside>
    </article>
  </div>
</template>
