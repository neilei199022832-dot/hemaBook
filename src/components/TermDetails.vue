<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Activity, BookOpen, CircleCheck, Circle, ExternalLink, Hand, TriangleAlert, Zap } from 'lucide-vue-next'
import type { HemaTerm } from '@/models/hema'
import { useHemaStore } from '@/stores/hema'
import { traditionLabels } from '@/utils/labels'
import TermChip from '@/components/TermChip.vue'
import GripChip from '@/components/GripChip.vue'
import FencingScene from '@/components/FencingScene.vue'
import { guardChoice, sceneFor } from '@/fencing/variants'
import { isGuard } from '@/models/hema'


const store = useHemaStore()

// ── Исходная стойка для иллюстрации ──
const props = defineProps<{
  term: HemaTerm
  /** Подпись над названием: «Стойка», «Мастерский удар» и т.п. */
  label: string
  /** Блоки связей: заголовок + список id */
  relations: { title: string; ids: string[] }[]
}>()

const choice = computed(() =>
  isGuard(props.term) ? null : guardChoice(props.term.id, props.term.fromGuards)
)
/** Выбранная стойка; null — базовая сцена */
const startGuard = ref<string | null>(null)
const userPicked = ref(false)
watch(
  () => props.term.id,
  () => {
    startGuard.value = choice.value?.defaultGuard ?? null
    userPicked.value = false
  },
  { immediate: true }
)
function pickGuard(g: string | null) {
  startGuard.value = g
  userPicked.value = true
}
const scene = computed(() => sceneFor(props.term.id, startGuard.value))

// ── Цепь силы на иллюстрации ──
const chain = ref(false)
const sceneBox = ref<HTMLElement>()
watch(
  () => props.term.id,
  () => (chain.value = false)
)
function showChain() {
  chain.value = true
  sceneBox.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

</script>

<template>
  <article class="flex flex-col gap-8">
    <header class="flex flex-col gap-3">
      <div class="text-sm font-medium uppercase tracking-wider text-primary">{{ label }}</div>
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="font-serif text-3xl font-semibold sm:text-5xl">{{ term.name.original }}</h1>
          <div class="text-muted mt-1 text-lg">
            {{ term.name.ru }}
            <span v-if="term.name.aliases?.length" class="text-hint text-sm">
              · также {{ term.name.aliases.join(', ') }}
            </span>
          </div>
        </div>
        <button
          class="btn border border-border-default"
          :class="store.isLearned(term.id) ? 'bg-primary-muted text-primary' : 'hover:bg-surface-hover'"
          @click="store.toggleLearned(term.id)"
        >
          <CircleCheck v-if="store.isLearned(term.id)" class="size-4" />
          <Circle v-else class="size-4" />
          {{ store.isLearned(term.id) ? 'Изучено' : 'Отметить изученным' }}
        </button>
      </div>
      <a
        v-if="term.sources[0]?.url"
        :href="term.sources[0].url"
        target="_blank"
        rel="noopener"
        class="group flex w-fit max-w-full items-center gap-3 rounded-lg border border-border-default bg-surface-elevated px-4 py-2.5 transition-colors hover:border-border-focus"
      >
        <BookOpen class="size-5 shrink-0 text-primary" />
        <span class="flex min-w-0 flex-col">
          <span class="text-sm font-medium group-hover:text-primary">Читать в источнике</span>
          <span class="text-hint truncate text-xs">
            {{ term.sources[0].treatise }}<template v-if="term.sources[0].folio"> · {{ term.sources[0].folio }}</template>
          </span>
        </span>
        <ExternalLink class="size-4 shrink-0 text-content-tertiary group-hover:text-primary" />
      </a>
      <div v-if="term.grips?.length" class="flex flex-wrap items-center gap-2">
        <span class="text-hint text-sm">Хват:</span>
        <GripChip v-for="(g, i) in term.grips" :key="g.id" :use="g" :primary="i === 0" />
      </div>
      <div class="flex flex-wrap gap-2">
        <span
          v-for="t in term.tradition"
          :key="t"
          class="rounded-md bg-surface-muted px-2 py-0.5 text-xs text-content-secondary"
        >
          {{ traditionLabels[t] }}
        </span>
      </div>
    </header>

    <div class="grid gap-6 lg:grid-cols-[1fr_320px] lg:gap-8">
      <div class="flex flex-col gap-6">
        <!-- Анимированная иллюстрация -->
        <div v-if="scene" ref="sceneBox" class="card flex flex-col gap-3 p-2 sm:p-4">
          <div v-if="choice" class="flex flex-wrap items-center gap-1.5 px-1 pt-1 sm:px-0 sm:pt-0">
            <span class="text-hint mr-1 text-sm">Исходная стойка:</span>
            <button
              v-if="!choice.defaultGuard"
              class="cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
              :class="startGuard === null ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus hover:text-primary'"
              @click="pickGuard(null)"
            >
              Как в описании
            </button>
            <button
              v-for="g in choice.guards"
              :key="g"
              class="cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
              :class="startGuard === g ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus hover:text-primary'"
              :title="store.getGuard(g)?.summary"
              @click="pickGuard(g)"
            >
              {{ store.getGuard(g)?.name.original ?? g }}
            </button>
          </div>
          <FencingScene :key="`${term.id}:${startGuard}`" v-model:chain="chain" :scene="scene" :autoplay="userPicked || chain" />
        </div>
        <div v-else class="card flex aspect-video items-center justify-center text-hint" :class="{ 'p-0': term.image }">
          <img v-if="term.image" :src="term.image" :alt="term.name.original" class="h-full w-full rounded-lg object-cover" />
          <span v-else class="text-sm">Иллюстрация появится здесь</span>
        </div>

        <section class="flex flex-col gap-3 leading-relaxed">
          <p v-for="(p, i) in term.description" :key="i">{{ p }}</p>
        </section>

        <section v-if="term.keyPoints?.length" class="flex flex-col gap-2">
          <h2 class="text-lg font-semibold">Ключевые моменты</h2>
          <ul class="list-disc space-y-1 pl-5 text-content-secondary">
            <li v-for="(k, i) in term.keyPoints" :key="i">{{ k }}</li>
          </ul>
        </section>

        <!-- Биомеханика: современная интерпретация -->
        <section v-if="term.biomech" class="card flex flex-col gap-4 p-4 sm:p-5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="flex items-center gap-2 text-lg font-semibold">
              <Activity class="size-5 text-emerald-600 dark:text-emerald-400" /> Биомеханика
            </h2>
            <span class="rounded-md bg-surface-muted px-2 py-0.5 text-xs text-content-secondary">
              Современная интерпретация
            </span>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <h3 class="flex items-center gap-1.5 text-sm font-semibold">
                <Zap class="size-4 text-emerald-600 dark:text-emerald-400" /> Откуда сила
              </h3>
              <p class="text-sm leading-relaxed text-content-secondary">{{ term.biomech.power }}</p>
            </div>
            <div class="flex flex-col gap-1.5">
              <h3 class="flex items-center gap-1.5 text-sm font-semibold">
                <Hand class="size-4 text-emerald-600 dark:text-emerald-400" /> Запястья и хват
              </h3>
              <p class="text-sm leading-relaxed text-content-secondary">{{ term.biomech.wrist }}</p>
            </div>
          </div>
          <p v-if="term.biomech.note" class="rounded-md bg-emerald-500/10 px-3 py-2 text-sm">
            {{ term.biomech.note }}
          </p>
          <div class="flex flex-col gap-1.5">
            <h3 class="text-sm font-semibold">Эргономические ошибки</h3>
            <ul class="list-disc space-y-1 pl-5 text-sm text-content-secondary">
              <li v-for="(e, i) in term.biomech.errors" :key="i">{{ e }}</li>
            </ul>
          </div>
          <button v-if="scene" class="btn btn-ghost self-start border border-border-default text-sm" @click="showChain">
            <Activity class="size-4" /> Показать цепь силы на анимации
          </button>
        </section>

        <section v-if="term.mistakes?.length" class="flex flex-col gap-2">
          <h2 class="flex items-center gap-2 text-lg font-semibold">
            <TriangleAlert class="size-5 text-primary" /> Типичные ошибки
          </h2>
          <ul class="list-disc space-y-1 pl-5 text-content-secondary">
            <li v-for="(m, i) in term.mistakes" :key="i">{{ m }}</li>
          </ul>
        </section>
      </div>

      <aside class="grid content-start gap-4 sm:grid-cols-2 lg:flex lg:flex-col lg:gap-5">
        <template v-for="r in relations" :key="r.title">
          <section v-if="r.ids.length" class="card flex flex-col gap-3 p-4">
            <h3 class="text-hint text-xs font-medium uppercase tracking-wider">{{ r.title }}</h3>
            <div class="flex flex-wrap gap-2">
              <TermChip v-for="id in r.ids" :key="id" :id="id" />
            </div>
          </section>
        </template>

        <section class="card flex flex-col gap-2 p-4">
          <h3 class="text-hint flex items-center gap-2 text-xs font-medium uppercase tracking-wider">
            <BookOpen class="size-4" /> Источники
          </h3>
          <ul class="space-y-1 text-sm text-content-secondary">
            <li v-for="s in term.sources" :key="s.treatise">
              <a
                v-if="s.url"
                :href="s.url"
                target="_blank"
                rel="noopener"
                class="inline-flex items-start gap-1.5 underline decoration-border-default underline-offset-2 hover:text-primary hover:decoration-current"
              >
                {{ s.treatise }}
                <ExternalLink class="mt-0.5 size-3.5 shrink-0" />
              </a>
              <span v-else>{{ s.treatise }}</span>
              <span v-if="s.folio" class="text-hint">, {{ s.folio }}</span>
            </li>
          </ul>
          <a
            href="https://wiktenauer.com/wiki/Johannes_Liechtenauer"
            target="_blank"
            rel="noopener"
            class="text-hint mt-1 inline-flex items-center gap-1 text-xs hover:text-primary"
          >
            Стихи Лихтенауэра и все глоссы на Wiktenauer <ExternalLink class="size-3" />
          </a>
        </section>
      </aside>
    </div>
  </article>
</template>
