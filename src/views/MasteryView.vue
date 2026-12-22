<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useElementSize } from '@vueuse/core'
import { RouterLink } from 'vue-router'
import { ArrowRight, GraduationCap, X } from 'lucide-vue-next'
import { isGuard, type HemaTerm } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import { MASTERED, masteryLabel, useMasteryStore } from '@/stores/mastery'
import { techniquesFrom } from '@/lesson/daily'
import { kindLabels, kindOrder } from '@/utils/labels'
import MasteryRing from '@/components/MasteryRing.vue'
import MasterySummary from '@/components/MasterySummary.vue'

/**
 * Карта мастерства — разворот книги: слева стойки, справа приёмы.
 * Нажатие на тему показывает, с чем она связана, и даёт проверить себя.
 */
const store = useHemaStore()
const mastery = useMasteryStore()

const isFiore = (t: HemaTerm) => t.tradition.length === 1 && t.tradition[0] === 'fiore'
const guardGroups = computed(() =>
  [
    { title: 'Основные стойки', items: store.visibleGuards.filter((g) => g.primary) },
    { title: 'Дополнительные', items: store.visibleGuards.filter((g) => !g.primary && !isFiore(g)) },
    { title: 'Стойки Фиоре', items: store.visibleGuards.filter((g) => !g.primary && isFiore(g)) }
  ].filter((g) => g.items.length)
)
const techniqueGroups = computed(() =>
  kindOrder.map((k) => ({ title: kindLabels[k], items: store.techniquesByKind(k) })).filter((g) => g.items.length)
)
const pages = computed(() => [
  { title: 'Стойки', groups: guardGroups.value as { title: string; items: HemaTerm[] }[] },
  { title: 'Приёмы', groups: techniqueGroups.value as { title: string; items: HemaTerm[] }[] }
])

// ── Фильтр ──
const FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'due', label: 'Пора повторить' },
  { id: 'weak', label: 'Проседают' },
  { id: 'new', label: 'Не начаты' }
] as const
type Filter = (typeof FILTERS)[number]['id']
const filter = ref<Filter>('all')
function matches(id: string, f: Filter) {
  const s = mastery.scoreOf(id)
  if (f === 'due') return mastery.isDue(id)
  if (f === 'weak') return s > 0 && s < 50
  if (f === 'new') return !s
  return true
}
const all = computed<HemaTerm[]>(() => [...store.visibleGuards, ...store.visibleTechniques])
const countOf = (f: Filter) => all.value.filter((t) => matches(t.id, f)).length

// ── Выбранная тема и её связи ──
const selectedId = ref<string | null>(null)
const selected = computed(() => all.value.find((t) => t.id === selectedId.value))
const select = (id: string) => (selectedId.value = selectedId.value === id ? null : id)
const own = computed<string[]>(() => {
  const t = selected.value
  if (!t) return []
  if (isGuard(t)) return techniquesFrom(t, store.visibleTechniques).map((x) => x.id)
  return store.visibleGuards.filter((g) => techniquesFrom(g, [t]).length).map((g) => g.id)
})
/** Противодействие: что ломает стойку или против каких стоек работает приём */
const against = computed<string[]>(() => {
  const t = selected.value
  if (!t) return []
  if (isGuard(t))
    return store.visibleTechniques.filter((x) => t.brokenBy.includes(x.id) || x.counters.includes(t.id)).map((x) => x.id)
  return store.visibleGuards.filter((g) => g.brokenBy.includes(t.id) || t.counters.includes(g.id)).map((g) => g.id)
})
function dimmed(id: string) {
  if (selected.value) return id !== selected.value.id && !own.value.includes(id) && !against.value.includes(id)
  return !matches(id, filter.value)
}

// ── Линии связей на развороте ──
const spread = ref<HTMLElement>()
const { width, height } = useElementSize(spread)
const lines = ref<{ d: string; against: boolean }[]>([])
function measure() {
  const root = spread.value
  const from = selected.value && root?.querySelector(`[data-node="${selected.value.id}"]`)
  // На узком экране страницы идут друг под другом: линии только мешали бы
  if (!root || !from || width.value < 900) return (lines.value = [])
  const o = root.getBoundingClientRect()
  const a = from.getBoundingClientRect()
  lines.value = [...new Set([...own.value, ...against.value])].flatMap((id) => {
    const el = root.querySelector(`[data-node="${id}"]`)
    if (!el) return []
    const b = el.getBoundingClientRect()
    const right = b.left > a.left
    const x1 = (right ? a.right : a.left) - o.left
    const x2 = (right ? b.left : b.right) - o.left
    const y1 = a.top + a.height / 2 - o.top
    const y2 = b.top + b.height / 2 - o.top
    const mid = (x1 + x2) / 2
    return [{ d: `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2}`, against: against.value.includes(id) }]
  })
}
watch([selected, own, against, width, height], () => nextTick(measure))
// Сменили школу — выбранной темы может не быть на карте
watch(selected, (t) => !t && (selectedId.value = null))

const link = (t: HemaTerm) => ({ name: isGuard(t) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: t.id } })
</script>

<template>
  <div class="flex flex-col gap-6" :class="selected ? 'pb-32' : ''">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Карта мастерства</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Процент растёт за чтение статей и верные ответы, а за ошибки и долгий перерыв снижается. Освоено — от
        {{ MASTERED }}%. Нажмите на тему, чтобы увидеть её связи.
      </p>
    </header>

    <MasterySummary :map-link="false" />

    <div class="flex flex-wrap gap-2" role="group" aria-label="Какие темы показать">
      <button
        v-for="f in FILTERS"
        :key="f.id"
        class="tap cursor-pointer rounded-full border px-3 py-1.5 text-sm"
        :class="filter === f.id ? 'border-primary bg-primary-muted text-primary' : 'border-border-default hover:border-border-focus'"
        :aria-pressed="filter === f.id"
        @click="((filter = f.id), (selectedId = null))"
      >
        {{ f.label }} <span class="text-hint tabular-nums">{{ countOf(f.id) }}</span>
      </button>
    </div>

    <div ref="spread" class="relative grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-24">
      <svg v-if="lines.length" class="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
        <path
          v-for="l in lines"
          :key="l.d"
          :d="l.d"
          fill="none"
          stroke-width="1.75"
          :class="l.against ? 'stroke-red-600' : 'stroke-primary'"
          :stroke-dasharray="l.against ? '5 4' : undefined"
        />
      </svg>

      <section v-for="page in pages" :key="page.title" class="flex min-w-0 flex-col gap-5">
        <h2 class="font-serif text-2xl font-semibold">{{ page.title }}</h2>
        <div v-for="g in page.groups" :key="g.title" class="flex flex-col gap-2">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">{{ g.title }}</h3>
          <div class="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
            <button
              v-for="t in g.items"
              :key="t.id"
              :data-node="t.id"
              class="relative flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border bg-surface-elevated p-2 text-left transition-opacity"
              :class="[
                selectedId === t.id ? 'border-primary ring-1 ring-primary' : 'border-border-default hover:border-border-focus',
                dimmed(t.id) ? 'opacity-30' : ''
              ]"
              :aria-pressed="selectedId === t.id"
              @click="select(t.id)"
            >
              <MasteryRing :score="mastery.scoreOf(t.id)" :due="mastery.isDue(t.id)" :size="38" />
              <span class="min-w-0 text-sm leading-tight font-medium [overflow-wrap:anywhere]">{{ t.name.original }}</span>
            </button>
          </div>
        </div>
      </section>
    </div>

    <!-- Выбранная тема -->
    <Transition name="reveal-panel">
      <aside
        v-if="selected"
        class="card fixed inset-x-3 bottom-20 z-20 mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-3 p-4 shadow-xl md:bottom-6"
        aria-live="polite"
      >
        <MasteryRing :score="mastery.scoreOf(selected.id)" :due="mastery.isDue(selected.id)" :size="48" />
        <div class="min-w-0 flex-1">
          <div class="font-serif text-lg leading-tight font-semibold">{{ selected.name.original }}</div>
          <div class="text-muted text-sm">
            {{ selected.name.ru }} · {{ masteryLabel(mastery.scoreOf(selected.id)).toLowerCase() }}
          </div>
          <div class="text-hint text-xs">
            {{ isGuard(selected) ? 'Приёмов из неё' : 'Стоек, из которых проводят' }}: {{ own.length }}
            <template v-if="against.length">
              · <span class="text-red-600 dark:text-red-400">{{ isGuard(selected) ? 'её ломают' : 'работает против стоек' }}: {{ against.length }}</span>
            </template>
          </div>
        </div>
        <button class="btn-ghost p-2 sm:order-last" aria-label="Снять выбор" @click="selectedId = null"><X class="size-4" /></button>
        <div class="flex w-full gap-2 sm:w-auto">
          <RouterLink :to="{ name: RouteName.QuizPage, query: { t: selected.id } }" class="btn btn-primary">
            <GraduationCap class="size-4" /> Проверить себя
          </RouterLink>
          <RouterLink :to="link(selected)" class="btn btn-ghost border border-border-default">
            Статья <ArrowRight class="size-4" />
          </RouterLink>
        </div>
      </aside>
    </Transition>
  </div>
</template>

<style scoped>
.reveal-panel-enter-active,
.reveal-panel-leave-active {
  transition:
    opacity 0.2s,
    translate 0.2s;
}
.reveal-panel-enter-from,
.reveal-panel-leave-to {
  opacity: 0;
  translate: 0 12px;
}
</style>
