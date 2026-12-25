<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Activity, BookOpen, Camera, CircleCheck, CircleX, Dumbbell, ExternalLink, Hand, Repeat, TriangleAlert, Zap } from 'lucide-vue-next'
import type { MistakeDemo } from '@/models/hema'
import { mistakeScene } from '@/fencing/mistakes'
import type { HemaTerm } from '@/models/hema'
import { useHemaStore } from '@/stores/hema'
import { traditionLabels } from '@/utils/labels'
import TermChip from '@/components/TermChip.vue'
import MasteryPanel from '@/components/MasteryPanel.vue'
import { useSwipeNav } from '@/composables/useSwipeNav'
import TermPager from '@/components/TermPager.vue'
import GripChip from '@/components/GripChip.vue'
import FencingScene from '@/components/FencingScene.vue'
import TermPlates from '@/components/TermPlates.vue'
import { GUARD_POSE, detectOppGuard, guardChoice, reaches, sceneFor, withOppGuard } from '@/fencing/variants'
import { RouterLink, useRoute } from 'vue-router'
import { useMediaQuery } from '@vueuse/core'
import { RouteName } from '@/models/RouteName'
import { CAMERA_STRIKES } from '@/camera/strikes'
import { isGuard } from '@/models/hema'


const store = useHemaStore()

// ── Исходная стойка для иллюстрации ──
const props = defineProps<{
  term: HemaTerm
  /** Подпись над названием: «Стойка», «Мастерский удар» и т.п. */
  label: string
  /** Блоки связей: заголовок + список id */
  relations: { title: string; ids: string[]; query?: Record<string, string>; note?: string }[]
}>()

const choice = computed(() =>
  isGuard(props.term) ? null : guardChoice(props.term.id, props.term.fromGuards)
)
/** Выбранная стойка; null — базовая сцена */
const startGuard = ref<string | null>(null)
const userPicked = ref(false)
const route = useRoute()
const queryId = (k: string) => (typeof route.query[k] === 'string' ? (route.query[k] as string) : null)
watch(
  () => props.term.id,
  () => {
    // ?start=… — пришли со страницы стойки: показать приём из неё
    const fromQuery = queryId('start')
    startGuard.value = fromQuery && choice.value?.guards.includes(fromQuery) ? fromQuery : (choice.value?.defaultGuard ?? null)
    userPicked.value = false
  },
  { immediate: true }
)
function pickGuard(g: string | null) {
  startGuard.value = g
  userPicked.value = true
  showScene()
}
/** Настройки стоят под анимацией: выбрали вариант — вернуть её на экран, если она уехала */
function showScene() {
  sceneBox.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
// ── Стойка противника ──
const myScene = computed(() => sceneFor(props.term.id, startGuard.value))
/** Стойка противника в исходной иллюстрации */
const oppDefault = computed(() => (myScene.value ? detectOppGuard(myScene.value) : null))
/** Стойки, в которых удар из иллюстрации достаёт до противника: остальные не предлагаем */
const oppFits = computed(() => {
  const s = myScene.value
  return new Set(s && oppDefault.value ? Object.keys(GUARD_POSE).filter((g) => g === oppDefault.value || reaches(s, g)) : [])
})
/** Выбранная стойка противника; null — как в описании */
const oppGuard = ref<string | null>(null)
watch(
  () => props.term.id,
  () => {
    // ?opp=… — пришли со страницы стойки, которую этот приём ломает
    const q = queryId('opp')
    oppGuard.value = q && oppFits.value.has(q) ? q : null
  },
  { immediate: true }
)
/** Стойки, против которых приём осмыслен: из «работает против» и «ломает» */
const oppRelevant = computed(() => {
  if (!oppDefault.value || isGuard(props.term)) return []
  const id = props.term.id
  const ids = [
    oppDefault.value,
    ...props.term.counters.filter((c) => store.getGuard(c)),
    ...store.allGuards.filter((g) => g.brokenBy.includes(id)).map((g) => g.id),
    'pflug'
  ]
  return [...new Set(ids)].filter((g) => oppFits.value.has(g))
})
/** Остальные стойки выбранной школы — в выпадающем списке */
const oppOthers = computed(() =>
  store.visibleGuards.filter((g) => oppFits.value.has(g.id) && !oppRelevant.value.includes(g.id))
)
const oppActive = computed(() => oppGuard.value ?? oppDefault.value)
function pickOpp(g: string) {
  oppGuard.value = g === oppDefault.value ? null : g
  userPicked.value = true
  showScene()
}
const baseScene = computed(() => (myScene.value ? withOppGuard(myScene.value, oppGuard.value) : undefined))

// ── Правильно / с ошибкой ──
const mistake = ref<MistakeDemo | null>(null)
watch(
  () => props.term.id,
  () => (mistake.value = null)
)
const scene = computed(() =>
  baseScene.value && mistake.value
    ? mistakeScene(baseScene.value, mistake.value.kind, mistake.value.at ?? 'power', mistake.value.label)
    : baseScene.value
)
const variantPicked = ref(false)
function pickMistake(m: MistakeDemo | null) {
  mistake.value = m
  variantPicked.value = true
  showScene()
}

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

/** На широком экране гравюры стоят рядом с анимацией, на узком — сразу под ней */
const wide = useMediaQuery('(min-width: 1024px)')

// Свайп по статье — к соседней стойке или приёму
const articleEl = ref<HTMLElement>()
const pager = ref<InstanceType<typeof TermPager>>()
useSwipeNav(
  articleEl,
  () => pager.value?.go('prev'),
  () => pager.value?.go('next')
)
</script>

<template>
  <article ref="articleEl" class="flex flex-col gap-5 sm:gap-8">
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
        <MasteryPanel :id="term.id" />
      </div>
    </header>

    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
      <div class="flex min-w-0 flex-col gap-6">
        <!-- Анимированная иллюстрация -->
        <div v-if="scene" ref="sceneBox" class="card flex flex-col gap-3 p-2 sm:p-4">
          <FencingScene
            :key="`${term.id}:${startGuard}:${oppActive}:${mistake?.label ?? 'ok'}`"
            v-model:chain="chain"
            :scene="scene"
            :autoplay="userPicked || chain || variantPicked"
            :analysis="!!term.biomech"
          />
          <!-- Настройки показа — под анимацией: сначала движение, потом варианты -->
          <div v-if="choice || oppRelevant.length > 1 || oppOthers.length || term.biomech?.mistakes.length" class="flex flex-col gap-3 border-t border-border-default pt-3">
            <div v-if="choice" class="flex flex-wrap items-center gap-1.5 px-1 sm:px-0">
              <span class="text-hint mr-1 text-sm">Исходная стойка:</span>
              <button
                v-if="!choice.defaultGuard"
                class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
                :class="startGuard === null ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus hover:text-primary'"
                @click="pickGuard(null)"
              >
                Как в описании
              </button>
              <button
                v-for="g in choice.guards"
                :key="g"
                class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
                :class="startGuard === g ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus hover:text-primary'"
                :title="store.getGuard(g)?.summary"
                @click="pickGuard(g)"
              >
                {{ store.getGuard(g)?.name.original ?? g }}
              </button>
            </div>
            <!-- Стойка противника -->
            <div v-if="oppRelevant.length > 1 || oppOthers.length" class="flex flex-wrap items-center gap-1.5 px-1 sm:px-0">
              <span class="text-hint mr-1 text-sm">Противник:</span>
              <button
                v-for="g in oppRelevant"
                :key="g"
                class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
                :class="oppActive === g ? 'border-transparent bg-[#3b5b8a] text-white' : 'border-border-default hover:border-[#3b5b8a]/60'"
                :title="store.getGuard(g)?.summary"
                @click="pickOpp(g)"
              >
                {{ store.getGuard(g)?.name.original ?? g }}
              </button>
              <select
                v-if="oppOthers.length"
                class="input-base w-auto py-1 text-sm"
                :value="oppOthers.some((g) => g.id === oppActive) ? oppActive : ''"
                aria-label="Другая стойка противника"
                @change="pickOpp(($event.target as HTMLSelectElement).value)"
              >
                <option value="" disabled>Другая…</option>
                <option v-for="g in oppOthers" :key="g.id" :value="g.id">{{ g.name.original }}</option>
              </select>
            </div>

            <!-- Правильно / с ошибкой -->
            <div v-if="term.biomech?.mistakes.length" class="flex flex-col gap-2 px-1 sm:px-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-hint mr-1 text-sm">Вариант:</span>
                <button
                  class="tap inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-sm"
                  :class="!mistake ? 'border-emerald-600 bg-emerald-600 !text-white' : 'border-border-default hover:border-border-focus'"
                  :aria-pressed="!mistake"
                  @click="pickMistake(null)"
                >
                  <CircleCheck class="size-3.5" /> Правильно
                </button>
                <!-- Без анимации цвета текста: иначе, пока перестраивается сцена, кнопка на миг становится красной без текста -->
                <button
                  v-for="m in term.biomech.mistakes"
                  :key="m.label"
                  class="tap inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1 text-sm"
                  :class="
                    mistake?.label === m.label
                      ? 'border-red-600 bg-red-600 !text-white'
                      : 'border-border-default hover:border-red-500/70 hover:bg-red-500/10'
                  "
                  :aria-pressed="mistake?.label === m.label"
                  @click="pickMistake(m)"
                >
                  <CircleX class="size-3.5" /> {{ m.label }}
                </button>
              </div>
              <p v-if="mistake" class="rounded-md bg-red-500/10 px-3 py-2 text-sm">
                {{ mistake.explain }} <span class="text-hint">Красным отмечены перегруженные суставы.</span>
              </p>
            </div>
          </div>
        </div>
        <div v-else class="card flex aspect-video items-center justify-center text-hint" :class="{ 'p-0': term.image }">
          <img v-if="term.image" :src="term.image" :alt="term.name.original" class="h-full w-full rounded-lg object-cover" />
          <span v-else class="text-sm">Иллюстрация появится здесь</span>
        </div>

        <TermPlates v-if="!wide" :id="term.id" />

        <div class="flex flex-col gap-3">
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
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          <div v-if="scene" class="flex flex-wrap gap-2">
            <button class="btn btn-ghost border border-border-default text-sm" @click="showChain">
              <Activity class="size-4" /> Цепь силы на анимации
            </button>
            <button
              v-for="m in term.biomech.mistakes"
              :key="m.label"
              class="btn btn-ghost border border-border-default text-sm hover:text-red-600"
              @click="pickMistake(m)"
            >
              <CircleX class="size-4" /> Показать ошибку: {{ m.label.toLowerCase() }}
            </button>
            <RouterLink
              v-if="CAMERA_STRIKES.includes(term.id)"
              :to="{ name: RouteName.CameraPage, query: { t: term.id } }"
              class="btn btn-ghost border border-border-default text-sm hover:text-primary"
            >
              <Camera class="size-4" /> Проверить себя на камере
            </RouterLink>
          </div>

          <div v-if="term.biomech.exercises.length" class="flex flex-col gap-2 border-t border-border-default pt-4">
            <h3 class="text-sm font-semibold">Упражнения</h3>
            <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <li v-for="e in term.biomech.exercises" :key="e.title" class="flex gap-2.5 rounded-lg bg-surface-muted p-3">
                <component
                  :is="e.kind === 'drill' ? Repeat : Dumbbell"
                  class="mt-0.5 size-4 shrink-0"
                  :class="e.kind === 'drill' ? 'text-primary' : 'text-sky-600 dark:text-sky-400'"
                />
                <div class="flex flex-col gap-0.5">
                  <span class="text-sm font-medium">
                    {{ e.title }}
                    <span class="text-hint ml-1 text-xs font-normal">{{ e.kind === 'drill' ? 'техника' : 'физподготовка' }}</span>
                  </span>
                  <span class="text-sm text-content-secondary">{{ e.how }}</span>
                </div>
              </li>
            </ul>
          </div>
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

      <aside class="grid grid-cols-1 content-start gap-4 sm:grid-cols-2 lg:flex lg:flex-col lg:gap-5">
        <TermPlates v-if="wide" :id="term.id" />
        <template v-for="r in relations" :key="r.title">
          <section v-if="r.ids.length || r.note" class="card flex flex-col gap-3 p-4">
            <h3 class="text-hint text-xs font-medium uppercase tracking-wider">{{ r.title }}</h3>
            <p v-if="r.note" class="text-muted text-sm leading-relaxed">{{ r.note }}</p>
            <div v-if="r.ids.length" class="flex flex-wrap gap-2">
              <TermChip v-for="id in r.ids" :key="id" :id="id" :query="r.query" />
            </div>
          </section>
        </template>

        <section class="card flex flex-col gap-2 p-4">
          <h3 class="text-hint flex items-center gap-2 text-xs font-medium uppercase tracking-wider">
            <BookOpen class="size-4" /> Источники
          </h3>
          <ul class="space-y-1 text-sm text-content-secondary">
            <li v-for="s in term.sources" :key="`${s.treatise}|${s.folio ?? ''}|${s.url ?? ''}`">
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
    <TermPager ref="pager" :term="term" />
  </article>
</template>
