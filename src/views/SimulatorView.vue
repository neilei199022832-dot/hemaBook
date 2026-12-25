<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink, useRoute } from 'vue-router'
import { useMediaQuery } from '@vueuse/core'
import {
  BookOpen,
  Bot,
  Eye,
  Film,
  ExternalLink,
  Lightbulb,
  RefreshCw,
  Repeat,
  RotateCcw,
  Shield,
  Trophy
} from 'lucide-vue-next'
import FencingScene from '@/components/FencingScene.vue'
import SimOptionPreview from '@/components/SimOptionPreview.vue'
import FightReplay from '@/components/FightReplay.vue'
import { useSimulatorStore, type Side } from '@/stores/simulator'
import { RATING_LABEL, SIM_GUARDS } from '@/simulator/graph'
import { CHARACTERS, characterOf, type CharacterId } from '@/simulator/characters'
import type { FightOption, Rating } from '@/simulator/types'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'

const sim = useSimulatorStore()
const hema = useHemaStore()
const {
  redStarts,
  showHints,
  autoBlue,
  blueCharacter,
  startGuards,
  guards,
  begun,
  situation,
  options,
  guardChanges,
  history,
  scene,
  sceneKey,
  animating,
  actorSide,
  isOver,
  winner,
  lastMove,
  fight
} = storeToRefs(sim)

const RATING_CLASS: Record<Rating, string> = {
  best: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40',
  good: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/40',
  risky: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40',
  bad: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40'
}
const SIDE_CLASS: Record<Side, string> = {
  red: 'bg-red-700 text-white',
  blue: 'bg-[#3b5b8a] text-white'
}
const SIDE_LABEL: Record<Side, string> = { red: 'Красный (вы)', blue: 'Синий' }

/** Синий ходит сам — его варианты не показываем как выбор */
const waitingForAuto = computed(() => autoBlue.value && actorSide.value === 'blue' && !isOver.value)
/** Синий открывает бой сам — ждём кнопку, чтобы успеть выбрать стойки и очерёдность */
const needsStart = computed(() => waitingForAuto.value && !begun.value)

const feedback = computed(() => {
  const m = lastMove.value
  if (!m) return null
  const isBest = m.best.some((b) => b.id === m.option.id)
  return { ...m, isBest }
})

const redScore = computed(() => sim.scoreOf('red'))
const blueScore = computed(() => sim.scoreOf('blue'))

const termName = (id?: string) => (id ? hema.getTerm(id)?.name.original : undefined)
/** Первая (самая точная) ссылка на трактат для техники */
const sourceOf = (id?: string) => (id ? hema.getTerm(id)?.sources.find((s) => s.url) : undefined)
const guardTerm = (term: string) => hema.getGuard(term)
const SIDES: Side[] = ['red', 'blue']

/** Характер синего и совет из раздела «Стратегия» */
const character = computed(() => characterOf(blueCharacter.value))

/** Переход из «Стратегии»: ?vs=defender — синий сразу играет этот характер */
const route = useRoute()
const vs = CHARACTERS.find((c) => c.id === route.query.vs)
if (vs) {
  blueCharacter.value = vs.id as CharacterId
  autoBlue.value = true
}
const showGuardChange = ref(false)

/** Повтор всего боя после окончания */
const replayOpen = ref(false)
watch(isOver, (over) => !over && (replayOpen.value = false))
function openReplay() {
  replayOpen.value = true
  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
}
const currentGuardName = computed(() => {
  if (!actorSide.value) return ''
  const g = SIM_GUARDS.find((x) => x.key === guards.value[actorSide.value!])
  return g ? (guardTerm(g.term)?.name.original ?? '') : ''
})

// ── Предпросмотр хода: долгое наведение мышью, долгое нажатие пальцем или кнопка «глаз» ──
const isTouch = useMediaQuery('(hover: none)')
const preview = ref<{ option: FightOption; rect: DOMRect | null; mode: 'popover' | 'sheet' } | null>(
  null
)
const previewScene = computed(() => (preview.value ? sim.previewScene(preview.value.option) : null))

const HOVER_DELAY = 650
const PRESS_DELAY = 480
let hoverTimer: ReturnType<typeof setTimeout> | undefined
let closeTimer: ReturnType<typeof setTimeout> | undefined
let pressTimer: ReturnType<typeof setTimeout> | undefined
let pressStart: { x: number; y: number } | null = null
let longPressed = false

function openPreview(option: FightOption, el: Element | null, mode: 'popover' | 'sheet') {
  clearTimeout(closeTimer)
  preview.value = { option, rect: el?.getBoundingClientRect() ?? null, mode }
}
function closePreview() {
  clearTimeout(hoverTimer)
  clearTimeout(closeTimer)
  preview.value = null
}
function cancelClose() {
  clearTimeout(closeTimer)
}
function scheduleClose() {
  clearTimeout(closeTimer)
  closeTimer = setTimeout(() => {
    if (preview.value?.mode === 'popover') preview.value = null
  }, 220)
}

function onEnter(e: PointerEvent, option: FightOption) {
  if (e.pointerType !== 'mouse') return
  clearTimeout(closeTimer)
  clearTimeout(hoverTimer)
  const el = e.currentTarget as HTMLElement
  // Уже открыт предпросмотр — переключаемся сразу
  if (preview.value?.mode === 'popover') return openPreview(option, el, 'popover')
  hoverTimer = setTimeout(() => openPreview(option, el, 'popover'), HOVER_DELAY)
}
function onLeave(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  clearTimeout(hoverTimer)
  scheduleClose()
}
function onDown(e: PointerEvent, option: FightOption) {
  if (e.pointerType === 'mouse') return
  longPressed = false
  pressStart = { x: e.clientX, y: e.clientY }
  const el = e.currentTarget as HTMLElement
  clearTimeout(pressTimer)
  pressTimer = setTimeout(() => {
    longPressed = true
    openPreview(option, el, 'sheet')
    navigator.vibrate?.(12)
  }, PRESS_DELAY)
}
function onMove(e: PointerEvent) {
  if (!pressStart) return
  if (Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 10) cancelPress()
}
function cancelPress() {
  clearTimeout(pressTimer)
  pressStart = null
}
function onChoose(option: FightOption) {
  // Клик после долгого нажатия только открывает предпросмотр
  if (longPressed) {
    longPressed = false
    return
  }
  closePreview()
  sim.choose(option.id)
}
function onEye(e: MouseEvent, option: FightOption) {
  const el = (e.currentTarget as HTMLElement).closest('[data-option]')
  openPreview(option, el, isTouch.value ? 'sheet' : 'popover')
}
function chooseFromPreview() {
  const o = preview.value?.option
  closePreview()
  if (o) sim.choose(o.id)
}

watch(animating, (a) => a && closePreview())
onBeforeUnmount(() => {
  clearTimeout(hoverTimer)
  clearTimeout(closeTimer)
  clearTimeout(pressTimer)
})
</script>

<template>
  <div class="flex flex-col gap-4 sm:gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Эмулятор боя</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Выбирайте действия по очереди за красного и синего бойца. Каждое действие оценивается по
        логике Лихтенауэра: что лучше сделать в этой ситуации и почему.
      </p>
    </header>

    <!-- Настройки -->
    <section class="card flex flex-wrap items-center gap-x-6 gap-y-3 p-3 text-sm">
      <div class="flex items-center gap-2">
        <span class="text-hint">Начинает:</span>
        <div class="flex overflow-hidden rounded-md border border-border-default">
          <button
            v-for="v in [true, false]"
            :key="String(v)"
            class="cursor-pointer px-3 py-1.5 transition-colors"
            :class="redStarts === v ? (v ? SIDE_CLASS.red : SIDE_CLASS.blue) : 'hover:bg-surface-hover'"
            @click="redStarts !== v && sim.swapSides()"
          >
            {{ v ? 'Красный' : 'Синий' }}
          </button>
        </div>
      </div>
      <label class="tap flex cursor-pointer items-center gap-2">
        <input v-model="showHints" type="checkbox" class="size-4 accent-[var(--primary)]" />
        <Lightbulb class="size-4 text-content-tertiary" /> Подсказки до выбора
      </label>
      <label class="tap flex cursor-pointer items-center gap-2">
        <input v-model="autoBlue" type="checkbox" class="size-4 accent-[var(--primary)]" />
        <Bot class="size-4 text-content-tertiary" /> Синий ходит сам
      </label>
      <label v-if="autoBlue" class="flex items-center gap-2">
        <span class="text-hint">Характер:</span>
        <select v-model="blueCharacter" class="input-base py-1 pr-7 pl-2 text-sm">
          <option v-for="c in CHARACTERS" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>
      <button class="btn-ghost ml-auto border border-border-default px-3 py-1.5" @click="sim.reset()">
        <RotateCcw class="size-4" /> Заново
      </button>
    </section>

    <!-- Характер синего -->
    <section
      v-if="autoBlue"
      class="card flex flex-col gap-1.5 border-l-4 border-l-[#3b5b8a] p-3 text-sm sm:flex-row sm:items-center sm:gap-3"
    >
      <p class="min-w-0 flex-1">
        <span class="font-semibold">Синий — {{ character.name.toLowerCase() }}.</span>
        <span class="text-muted"> {{ character.text }}</span>
      </p>
      <RouterLink
        v-if="character.strategy"
        :to="{ name: RouteName.StrategyPage, query: { type: character.strategy } }"
        class="shrink-0 font-medium text-primary hover:underline"
      >
        Как с ним бороться →
      </RouterLink>
    </section>

    <!-- Выбор стоек -->
    <section v-if="!begun" class="card flex flex-col gap-4 p-4">
      <h2 class="flex items-center gap-2 font-semibold">
        <Shield class="size-5 text-primary" /> Стойки перед боем
      </h2>
      <div v-for="side in SIDES" :key="side" class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <span
          class="w-fit shrink-0 rounded px-2 py-0.5 text-center text-xs font-medium sm:w-28"
          :class="SIDE_CLASS[side]"
        >
          {{ SIDE_LABEL[side] }}
        </span>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="g in SIM_GUARDS"
            :key="g.key"
            class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
            :class="
              startGuards[side] === g.key
                ? 'border-transparent ' + SIDE_CLASS[side]
                : 'border-border-default hover:border-border-focus hover:text-primary'
            "
            :title="guardTerm(g.term)?.summary"
            @click="sim.setGuard(side, g.key)"
          >
            {{ guardTerm(g.term)?.name.original }}
          </button>
        </div>
      </div>
      <p class="text-hint text-xs">
        От стоек зависят варианты атаки и их оценка: каждую из четырёх основных стоек ломает свой
        мастерский удар.
      </p>
    </section>

    <div class="grid gap-4 lg:grid-cols-[1fr_400px] lg:gap-6">
      <!-- Сцена и разбор: на телефоне сцена прилипает к верху, пока выбираешь ход -->
      <div class="contents lg:sticky lg:top-0 lg:flex lg:flex-col lg:gap-4 lg:self-start ">
        
        <div v-if="replayOpen && isOver" class="card self-start p-3 sm:p-4 ">
          <div class="mb-3 flex items-center justify-between gap-2">
            <h2 class="flex items-center gap-2 font-semibold">
              <Film class="size-5 text-primary" /> Повтор боя
            </h2>
            <button class="btn-ghost px-2 py-1 text-sm" @click="replayOpen = false">Закрыть</button>
          </div>
          <FightReplay :scene="fight.scene" :marks="fight.marks" />
        </div>
        <div
          v-else
          class="card sticky top-0 z-20 -mx-1 self-start p-2 shadow-lg sm:mx-0 sm:p-4 lg:static lg:shadow-sm w-full"
        >
          <FencingScene
            :play-key="sceneKey"
            :scene="scene"
            :active="true"
            once
            @finished="sim.onAnimationEnd()"
          />
          <div class="absolute right-2 bottom-2 sm:static sm:mt-2 sm:flex sm:justify-end">
            <button
              class="btn-ghost px-2 py-1 text-sm sm:px-3 sm:py-1.5"
              :disabled="animating || !history.length"
              title="Повторить ход"
              @click="sim.replay()"
            >
              <Repeat class="size-4" /> <span class="hidden sm:inline">Повторить ход</span>
            </button>
          </div>
        </div>

        <!-- Разбор последнего хода -->
        <div v-if="feedback" class="card flex flex-col gap-3 p-4">
          <div class="flex flex-wrap items-center gap-2">
            <span class="rounded px-2 py-0.5 text-xs font-medium" :class="SIDE_CLASS[feedback.side]">
              {{ SIDE_LABEL[feedback.side] }}
            </span>
            <span class="font-semibold">{{ feedback.option.label }}</span>
            <span class="rounded-full border px-2 py-0.5 text-xs" :class="RATING_CLASS[feedback.option.rating]">
              {{ RATING_LABEL[feedback.option.rating] }}
            </span>
          </div>
          <p class="text-muted text-sm leading-relaxed">{{ sim.fill(feedback.option.why) }}</p>
          <a
            v-if="sourceOf(feedback.option.technique)"
            :href="sourceOf(feedback.option.technique)!.url"
            target="_blank"
            rel="noopener"
            class="text-hint inline-flex w-fit items-start gap-1.5 text-xs hover:text-primary"
          >
            <BookOpen class="mt-px size-3.5 shrink-0" />
            <span>
              {{ sourceOf(feedback.option.technique)!.treatise }} ·
              {{ sourceOf(feedback.option.technique)!.folio }}
            </span>
            <ExternalLink class="mt-px size-3 shrink-0" />
          </a>
          <div v-if="!feedback.isBest" class="rounded-md bg-surface-muted p-3 text-sm">
            <div class="mb-1 flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
              <Lightbulb class="size-4" /> Лучше было бы:
            </div>
            <div v-for="b in feedback.best" :key="b.id" class="mt-1">
              <span class="font-medium">{{ b.label }}</span>
              <span class="text-muted"> — {{ sim.fill(b.why) }}</span>
              <a
                v-if="sourceOf(b.technique)"
                :href="sourceOf(b.technique)!.url"
                target="_blank"
                rel="noopener"
                class="text-hint ml-1 inline-flex items-center gap-1 text-xs hover:text-primary"
              >
                <BookOpen class="size-3" /> источник
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Ход -->
      <aside class="flex flex-col gap-4 lg:col-start-2 lg:row-start-1">
        <section v-if="!isOver" class="card flex flex-col gap-3 p-4">
          <div class="flex items-start justify-between gap-2">
            <h2 class="text-lg leading-snug font-semibold">{{ sim.fill(situation.title) }}</h2>
            <span
              v-if="actorSide"
              class="shrink-0 rounded px-2 py-0.5 text-xs font-medium"
              :class="SIDE_CLASS[actorSide]"
            >
              Ход: {{ actorSide === 'red' ? 'красный' : 'синий' }}
            </span>
          </div>
          <p class="text-muted text-sm leading-relaxed">{{ sim.fill(situation.text) }}</p>

          <button v-if="needsStart" class="btn btn-primary self-start" @click="sim.begin()">Начать бой</button>
          <div v-else-if="waitingForAuto" class="text-hint flex items-center gap-2 py-4 text-sm">
            <Bot class="size-4 animate-pulse" /> Синий выбирает действие…
          </div>
          <div v-else class="flex flex-col gap-2">
            <div
              v-for="o in options"
              :key="o.id"
              data-option
              class="group flex rounded-md border transition-colors select-none [-webkit-touch-callout:none]"
              :class="[
                preview?.option.id === o.id
                  ? 'border-border-focus bg-surface-hover'
                  : 'border-border-default hover:border-border-focus hover:bg-surface-hover',
                animating ? 'pointer-events-none opacity-60' : ''
              ]"
              @pointerenter="onEnter($event, o)"
              @pointerleave="onLeave"
              @pointerdown="onDown($event, o)"
              @pointermove="onMove"
              @pointerup="cancelPress"
              @pointercancel="cancelPress"
              @contextmenu.prevent
            >
              <button
                class="flex min-w-0 flex-1 cursor-pointer flex-col gap-1 p-3 text-left"
                :disabled="animating"
                @click="onChoose(o)"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-medium group-hover:text-primary">{{ o.label }}</span>
                  <span
                    v-if="showHints"
                    class="shrink-0 rounded-full border px-2 py-0.5 text-xs"
                    :class="RATING_CLASS[o.rating]"
                  >
                    {{ RATING_LABEL[o.rating] }}
                  </span>
                </div>
                <span v-if="showHints" class="text-hint text-xs leading-snug">{{ sim.fill(o.why) }}</span>
              </button>
              <button
                class="flex shrink-0 cursor-pointer items-center border-l border-border-default px-3 text-content-tertiary hover:text-primary"
                title="Посмотреть ход"
                aria-label="Посмотреть ход"
                @click.stop="onEye($event, o)"
              >
                <Eye class="size-4" />
              </button>
            </div>

            <p class="text-hint text-xs">
              {{ isTouch ? 'Удерживайте вариант' : 'Задержите курсор на варианте' }} или нажмите
              <Eye class="inline size-3.5 align-[-2px]" />, чтобы посмотреть ход до выбора.
            </p>

            <!-- Смена стойки -->
            <div v-if="guardChanges.length" class="mt-1 border-t border-border-default pt-3">
              <button
                class="text-hint tap flex w-full cursor-pointer items-center justify-between text-sm hover:text-primary"
                @click="showGuardChange = !showGuardChange"
              >
                <span class="flex items-center gap-1.5">
                  <Shield class="size-4" /> Сменить стойку
                  <span v-if="currentGuardName">(сейчас {{ currentGuardName }})</span>
                </span>
                <span>{{ showGuardChange ? '−' : '+' }}</span>
              </button>
              <div v-if="showGuardChange" class="mt-2 flex flex-wrap gap-1.5">
                <button
                  v-for="o in guardChanges"
                  :key="o.id"
                  data-option
                  class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors select-none [-webkit-touch-callout:none] hover:border-border-focus hover:text-primary disabled:opacity-60"
                  :class="preview?.option.id === o.id ? 'border-border-focus text-primary' : 'border-border-default'"
                  :disabled="animating"
                  @pointerenter="onEnter($event, o)"
                  @pointerleave="onLeave"
                  @pointerdown="onDown($event, o)"
                  @pointermove="onMove"
                  @pointerup="cancelPress"
                  @pointercancel="cancelPress"
                  @contextmenu.prevent
                  @click="onChoose(o)"
                >
                  {{ o.label.replace('Перейти в ', '') }}
                </button>
              </div>
              <p v-if="showGuardChange && showHints" class="text-hint mt-2 text-xs">
                Смена стойки — не атака: ход перейдёт к противнику.
              </p>
            </div>
          </div>
        </section>

        <!-- Итог -->
        <section v-else class="card flex flex-col items-center gap-3 p-6 text-center">
          <Trophy
            class="size-10"
            :class="winner === 'red' ? 'text-red-600' : winner === 'blue' ? 'text-[#3b5b8a]' : 'text-content-tertiary'"
          />
          <h2 class="text-2xl font-semibold">
            {{ winner === 'both' ? 'Обоюдное попадание' : winner === 'red' ? 'Красный попал' : 'Синий попал' }}
          </h2>
          <p class="text-muted text-sm">
            {{ winner === 'both' ? 'В бою острым оружием это поражение обоих.' : 'Поединок окончен.' }}
          </p>
          <div class="grid w-full grid-cols-2 gap-2 pt-2 text-sm">
            <div class="rounded-md bg-surface-muted p-3">
              <div class="text-hint text-xs">Решения красного</div>
              <div class="text-xl font-semibold">{{ redScore ?? '—' }}<span v-if="redScore !== null">%</span></div>
            </div>
            <div class="rounded-md bg-surface-muted p-3">
              <div class="text-hint text-xs">Решения синего</div>
              <div class="text-xl font-semibold">{{ blueScore ?? '—' }}<span v-if="blueScore !== null">%</span></div>
            </div>
          </div>
          <button class="btn-primary w-full" :disabled="replayOpen" @click="openReplay">
            <Film class="size-4" /> Смотреть бой целиком
          </button>
          <div class="flex flex-wrap justify-center gap-2">
            <button class="btn-ghost border border-border-default" @click="sim.reset()">
              <RefreshCw class="size-4" /> Ещё раз
            </button>
            <button class="btn-ghost border border-border-default" @click="sim.swapSides()">
              <Repeat class="size-4" /> Поменять, кто начинает
            </button>
          </div>
        </section>

        <!-- Журнал -->
        <section v-if="history.length" class="card flex flex-col gap-2 p-4">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Ход поединка</h3>
          <ol class="flex flex-col gap-2 text-sm">
            <li v-for="(m, i) in history" :key="i" class="flex items-start gap-2">
              <span class="mt-1.5 size-2.5 shrink-0 rounded-full" :class="m.side === 'red' ? 'bg-red-700' : 'bg-[#3b5b8a]'" />
              <div class="flex flex-1 flex-wrap items-center gap-x-2 gap-y-1">
                <span>{{ m.option.label }}</span>
                <span class="rounded-full border px-1.5 text-[11px]" :class="RATING_CLASS[m.option.rating]">
                  {{ RATING_LABEL[m.option.rating] }}
                </span>
                <RouterLink
                  v-if="m.option.technique && termName(m.option.technique)"
                  :to="{
                    name: hema.getGuard(m.option.technique) ? RouteName.GuardPage : RouteName.TechniquePage,
                    params: { id: m.option.technique }
                  }"
                  class="text-hint inline-flex items-center gap-1 text-xs hover:text-primary"
                >
                  <BookOpen class="size-3" /> {{ termName(m.option.technique) }}
                </RouterLink>
              </div>
            </li>
          </ol>
        </section>
      </aside>
    </div>

    <SimOptionPreview
      v-if="preview && previewScene"
      :key="preview.option.id"
      :option="preview.option"
      :scene="previewScene"
      :show-hints="showHints"
      :mode="preview.mode"
      :anchor="preview.rect"
      :fill="sim.fill"
      @enter="cancelClose"
      @leave="scheduleClose"
      @close="closePreview"
      @choose="chooseFromPreview"
    />
  </div>
</template>
