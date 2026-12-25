<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink } from 'vue-router'
import { useMediaQuery, useStorage, useElementSize } from '@vueuse/core'
import { BookOpen, ChevronDown, ChevronUp, Film, GraduationCap, Lightbulb, Play, RefreshCw, Repeat, Shield, Square, Timer, Trophy, Volume2, Zap } from 'lucide-vue-next'
import FencingScene from '@/components/FencingScene.vue'
import FightReplay from '@/components/FightReplay.vue'
import MoveReview from '@/components/MoveReview.vue'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import TermChip from '@/components/TermChip.vue'
import { useDuelStore } from '@/stores/simulator'
import { useOpponentsStore, type DuelResult } from '@/stores/opponents'
import { useHemaStore } from '@/stores/hema'
import { useJournalStore } from '@/stores/journal'
import { useMasteryStore } from '@/stores/mastery'
import { reviewOf } from '@/simulator/review'
import { speak, speaking, stopSpeaking } from '@/composables/useSpeech'
import { preloadVoice } from '@/composables/recordedVoice'
import { spokenLine } from '@/data/voicePhrases'
import { RATING_LABEL, SIM_GUARDS } from '@/simulator/graph'
import { characterOf, tagsOf } from '@/simulator/characters'
import { REACTION_TIME, eventOfMove, lineOf, type LineEvent, type Opponent } from '@/simulator/opponents'
import type { GuardName } from '@/fencing/poses'
import type { FightOption, Rating } from '@/simulator/types'
import { RouteName } from '@/models/RouteName'

/**
 * Бой с противником-ИИ: вы — красный, противник ходит сам по своему характеру и комментирует бой.
 * Пошагово или в режиме реакции: тогда на ход есть время, а на дистанции можно действовать, не дожидаясь противника.
 * Используется в уроке дня и на странице противника.
 */
const props = defineProps<{
  opponent: Opponent
  myGuard?: GuardName
  oppGuard?: GuardName
  /** Бой на счёт (лестница, экзамен): без подсказок, начинают по очереди */
  ranked?: boolean
  /** Имя противника — заголовок страницы */
  heading?: boolean
}>()
const emit = defineEmits<{ finished: [result: DuelResult] }>()

const duel = useDuelStore()
const records = useOpponentsStore()
const hema = useHemaStore()
const mastery = useMasteryStore()
const journal = useJournalStore()
const {
  showHints,
  startGuards,
  begun,
  situation,
  options,
  guardChanges,
  preemptOptions,
  canPreempt,
  history,
  scene,
  sceneKey,
  animating,
  actorSide,
  isOver,
  winner,
  lastMove,
  fight,
  redStarts
} = storeToRefs(duel)

const RATING_CLASS: Record<Rating, string> = {
  best: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40',
  good: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/40',
  risky: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40',
  bad: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40'
}

/** Подсказки до хода; в бою на счёт их нет */
const hints = computed(() => showHints.value && !props.ranked)

const character = computed(() => characterOf(props.opponent.character))

// ── Режим реакции ──
const reaction = useStorage('duel-reaction', false)
/** Сколько секунд противник ничего не делает: у новичка 10, у мастера 3 */
const windowSec = computed(() => REACTION_TIME[props.opponent.level])
// Пошагово ИИ отвечает почти сразу. В режиме реакции на дистанции он выжидает всё окно — за это время можно опередить его;
// в связке и под ударом ходить может только он, поэтому окно короче
duel.aiDelay = (st) => (reaction.value ? (st === 'start' ? windowSec.value * 1000 : 1200) : 700)

const myTurn = computed(() => begun.value && actorSide.value === 'red' && !isOver.value)
/** Сейчас можно действовать: ваш ход или, в режиме реакции, перехват на дистанции */
const canAct = computed(() => myTurn.value || (reaction.value && canPreempt.value))
const actions = computed<FightOption[]>(() =>
  myTurn.value ? [...options.value, ...guardChanges.value] : reaction.value && canPreempt.value ? preemptOptions.value : []
)

// Таймер окна
const now = ref(Date.now())
const deadline = ref<number | null>(null)
const timerOn = computed(() => reaction.value && begun.value && !animating.value && !isOver.value && canAct.value)
watch(
  () => [timerOn.value, history.value.length, actorSide.value],
  () => (deadline.value = timerOn.value ? Date.now() + windowSec.value * 1000 : null),
  { immediate: true }
)
const left = computed(() => (deadline.value ? Math.max(0, deadline.value - now.value) / 1000 : 0))
const tick = setInterval(() => {
  now.value = Date.now()
  // Ваш ход, а время вышло — противник забирает инициативу или удар достигает цели
  if (deadline.value && now.value >= deadline.value && myTurn.value && !animating.value) {
    deadline.value = null
    duel.timeout()
  }
}, 100)
onBeforeUnmount(() => clearInterval(tick))

function act(o: FightOption) {
  if (animating.value) return
  if (!myTurn.value) duel.preempt()
  duel.choose(o.id)
}

// ── Реплики ──
const speech = ref('')
const say = (ev: LineEvent) => (speech.value = lineOf(props.opponent, ev, speech.value))
/** Реплика вслух — по кнопке, голосом этого персонажа */
const toggleVoice = () =>
  speaking.value ? stopSpeaking() : void speak(spokenLine(speech.value), props.opponent.id)
watch(() => props.opponent.id, preloadVoice, { immediate: true })
// Сменилась реплика — прежнюю не договариваем
watch(speech, stopSpeaking)
onBeforeUnmount(stopSpeaking)
/** Результат текущего боя уже записан */
let recorded = false

function start() {
  resetReview()
  duel.setup({
    guards: { red: props.myGuard ?? startGuards.value.red, blue: props.oppGuard ?? props.opponent.guard },
    character: props.opponent.character,
    redStarts: props.ranked ? true : undefined
  })
  recorded = false
  replayOpen.value = false
  say('intro')
}
onMounted(start)
watch(() => [props.opponent.id, props.myGuard, props.oppGuard], start)

function again() {
  resetReview()
  duel.reset()
  recorded = false
  replayOpen.value = false
  say('intro')
}
function swapStarter() {
  duel.swapSides()
  recorded = false
}
/** Следующая схватка того же боя: начинает другой */
function nextBout() {
  resetReview()
  swapStarter()
  replayOpen.value = false
  say('intro')
}
function begin() {
  sheetOpen.value = true
  startedAt = Date.now()
  duel.begin()
  // На телефоне шторка закрывает низ экрана: сцену поднимаем к верхнему краю
  if (!wide.value) void nextTick(() => stage.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
}

watch(
  () => history.value.length,
  (n, old) => {
    if (!n || n < (old ?? 0)) return
    const m = lastMove.value!
    if (m.side === 'blue') {
      const ev = eventOfMove(m.option)
      if (ev) say(ev)
      return
    }
    // На ваш ход отвечает не всегда — только на заметный
    const best = m.best.some((b) => b.id === m.option.id)
    if (best && Math.random() < 0.7) say('userGood')
    else if ((m.option.rating === 'bad' || m.option.rating === 'risky') && Math.random() < 0.8) say('userBad')
  }
)

/** Конец боя — после того, как доиграл последний удар */
const done = computed(() => isOver.value && !animating.value)
const result = computed<DuelResult | null>(() =>
  !winner.value ? null : winner.value === 'both' ? 'double' : winner.value === 'red' ? 'win' : 'loss'
)
watch(done, (d) => {
  if (!d || !result.value || recorded) return
  recorded = true
  say(result.value === 'win' ? 'lose' : result.value === 'loss' ? 'win' : 'double')
  records.record(props.opponent.id, result.value)
  learn(result.value)
  emit('finished', result.value)
})

// ── Чему научил бой: промахи — в повторение, верные приёмы — в карту мастерства ──
let startedAt = 0
const lesson = ref<ReturnType<typeof reviewOf> | null>(null)
function learn(r: DuelResult) {
  const l = reviewOf(history.value, 'red')
  l.missed = l.missed.filter((m) => hema.getTerm(m.id))
  l.missed.forEach((m) => mastery.miss(m.id))
  // С подсказками верный ход ничего не доказывает
  if (hints.value) l.shown = []
  l.shown = l.shown.filter((id) => hema.getTerm(id))
  l.shown.forEach((id) => mastery.answer(id, true))
  lesson.value = l
  journal.add({
    kind: 'duel',
    title: props.opponent.name,
    // Отошли от телефона посреди боя — это время не тренировка
    seconds: startedAt ? Math.min((Date.now() - startedAt) / 1000, 60 + history.value.length * 45) : 0,
    actions: l.moves,
    errors: l.errors,
    missed: l.missed.map((m) => m.id),
    result: r
  })
}

const feedback = computed(() => {
  const n = history.value.map((x) => x.side).lastIndexOf('red')
  if (n < 0) return null
  const m = history.value[n]
  return { ...m, n, isBest: m.best.some((b) => b.id === m.option.id) }
})
/** Номер хода, разбор которого уже прочитан кнопкой «Дальше» */
const readMove = ref(-1)
/** После ошибки варианты следующего хода ждут, пока вы не прочтёте разбор. В режиме реакции ждать некогда */
const mustRead = computed(() => {
  const f = feedback.value
  if (!f || f.isBest || reaction.value || readMove.value === f.n) return false
  return f.option.rating === 'bad' || f.option.rating === 'risky'
})
function resetReview() {
  readMove.value = -1
  lesson.value = null
}
const score = computed(() => duel.scoreOf('red'))

// ── Шторка действий: по группам ──
const sheetOpen = ref(true)
const stage = ref<HTMLElement>()
/** Шторка — только на телефоне; на широком экране действия всегда раскрыты в колонке */
const wide = useMediaQuery('(min-width: 768px)')
// Наступил ваш ход — шторка раскрывается сама
watch(canAct, (c) => c && (sheetOpen.value = true))

const GROUPS = ['Атака', 'Ответ', 'Связка', 'Защита', 'Передвижение', 'Стойка', 'Другое'] as const
type Group = (typeof GROUPS)[number]
const MOVES = new Set(['stepBack', 'approach', 'wait', 'retreat'])
function groupOf(o: FightOption): Group {
  if (o.id.startsWith('guard-')) return 'Стойка'
  if (MOVES.has(o.id)) return 'Передвижение'
  const t = tagsOf(o)
  if (t.includes('indirect')) return 'Связка'
  if (t.includes('counter')) return 'Ответ'
  if (t.includes('block')) return 'Защита'
  if (t.includes('attack') || t.includes('press') || t.includes('reach')) return 'Атака'
  return 'Другое'
}
const grouped = computed(() =>
  GROUPS.map((g) => ({ name: g, list: actions.value.filter((o) => groupOf(o) === g) })).filter((g) => g.list.length)
)

const guardTerm = (term: string) => hema.getGuard(term)
const guardLabel = (key: GuardName) => {
  const g = SIM_GUARDS.find((x) => x.key === key)
  return g ? (guardTerm(g.term)?.name.original ?? key) : key
}
const termName = (id?: string) => (id ? hema.getTerm(id)?.name.original : undefined)
const termLink = (id: string) => ({ name: hema.getGuard(id) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id } })

const replayOpen = ref(false)
const record = computed(() => records.recordOf(props.opponent.id))
const sheetVisible = computed(() => begun.value && !isOver.value)

/** На странице противника портрет высотой с имя и реплику, но не шире 38% строки: иначе на телефоне тексту тесно */
const introRow = ref<HTMLElement | null>(null)
const introText = ref<HTMLElement | null>(null)
const { width: introWidth } = useElementSize(introRow)
const { height: introHeight } = useElementSize(introText)
const avatarSize = computed(() =>
  props.heading ? Math.round(Math.max(64, Math.min(introHeight.value, introWidth.value * 0.38))) : 64
)
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- Противник и его реплика -->
    <div ref="introRow" class="flex items-start gap-3">
      <OpponentAvatar :opponent="opponent" :size="avatarSize" class="shadow-sm" />
      <div ref="introText" class="flex min-w-0 flex-1 flex-col gap-1.5">
        <div class="flex flex-wrap items-baseline gap-x-2">
          <component :is="heading ? 'h1' : 'span'" class="font-serif font-semibold" :class="heading ? 'text-2xl sm:text-3xl' : 'text-lg'">
            {{ opponent.name }}
          </component>
          <span class="text-hint text-xs">{{ opponent.title }} · {{ character.name.toLowerCase() }}</span>
        </div>
        <Transition name="speech" mode="out-in">
          <div v-if="speech" :key="speech" class="flex items-center gap-1.5">
            <p class="min-w-0 rounded-2xl rounded-tl-sm border border-border-default bg-surface-muted px-3 py-2 text-sm italic">
              «{{ speech }}»
            </p>
            <button
              type="button"
              class="btn-ghost shrink-0 rounded-full p-2"
              :title="speaking ? 'Остановить' : 'Озвучить реплику'"
              :aria-label="speaking ? 'Остановить озвучку' : 'Озвучить реплику'"
              @click="toggleVoice"
            >
              <Square v-if="speaking" class="size-5 text-primary" />
              <Volume2 v-else class="size-5 text-primary" />
            </button>
          </div>
        </Transition>
      </div>
    </div>

    <slot v-if="!begun" name="about" />

    <!-- Перед боем: сразу кнопка, под ней — стойка, кто начинает, режим -->
    <div v-if="!begun" class="card flex flex-col gap-3 p-3 text-sm">
      <button class="btn btn-primary w-full sm:w-auto sm:self-start" @click="begin"><Play class="size-4" /> Начать бой</button>
      <div class="flex flex-col gap-2">
        <span class="text-hint flex items-center gap-1.5"><Shield class="size-4" /> Ваша стойка</span>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="g in SIM_GUARDS"
            :key="g.key"
            class="tap cursor-pointer rounded-full border px-3 py-1 transition-colors"
            :class="startGuards.red === g.key ? 'border-transparent bg-red-700 text-white' : 'border-border-default hover:border-border-focus hover:text-primary'"
            :title="guardTerm(g.term)?.summary"
            :aria-pressed="startGuards.red === g.key"
            @click="duel.setGuard('red', g.key)"
          >
            {{ guardTerm(g.term)?.name.original }}
          </button>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span class="text-hint">{{ opponent.name }} стоит в {{ guardLabel(startGuards.blue) }}</span>
        <button v-if="!ranked" class="btn-ghost border border-border-default px-2.5 py-1 text-sm" @click="swapStarter">
          <Repeat class="size-4" /> Начинает: {{ redStarts ? 'вы' : opponent.name }}
        </button>
        <span v-else class="text-hint">Начинает: {{ redStarts ? 'вы' : opponent.name }}</span>
        <label v-if="!ranked" class="tap flex cursor-pointer items-center gap-2">
          <input v-model="showHints" type="checkbox" class="size-4 accent-[var(--primary)]" />
          <Lightbulb class="size-4 text-content-tertiary" /> Подсказки
        </label>
      </div>
      <label class="flex cursor-pointer items-start gap-2">
        <input v-model="reaction" type="checkbox" class="mt-0.5 size-4 accent-[var(--primary)]" />
        <span>
          <span class="flex items-center gap-1.5 font-medium"><Zap class="size-4 text-content-tertiary" /> Режим реакции</span>
          <span class="text-hint block text-xs leading-snug">
            На каждое решение — {{ windowSec }} с. Не успели на дистанции — инициатива уходит к противнику, под ударом —
            ответить уже нечем. На дистанции можно действовать, не дожидаясь его хода: сменить стойку и сразу ударить.
          </span>
        </span>
      </label>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-[1fr_340px]">
      <!-- Сцена -->
      <div class="flex flex-col gap-3">
        <div v-if="replayOpen && done" class="card p-3">
          <div class="mb-2 flex items-center justify-between">
            <span class="flex items-center gap-2 font-semibold"><Film class="size-4 text-primary" /> Повтор боя</span>
            <button class="btn-ghost px-2 py-1 text-sm" @click="replayOpen = false">Закрыть</button>
          </div>
          <FightReplay :scene="fight.scene" :marks="fight.marks" />
        </div>
        <div v-else ref="stage" class="card relative scroll-mt-2 p-2 sm:p-3">
          <FencingScene :play-key="sceneKey" :scene="scene" :active="true" once @finished="duel.onAnimationEnd()" />
          <div class="text-hint mt-1 flex justify-between px-1 text-xs">
            <span class="flex items-center gap-1.5"><span class="size-2 rounded-full bg-red-700" /> Вы</span>
            <span class="flex items-center gap-1.5">{{ opponent.name }} <span class="size-2 rounded-full bg-[#3b5b8a]" /></span>
          </div>
        </div>

        <!-- Разбор вашего хода. На телефоне во время боя он в шторке: здесь она бы его закрыла -->
        <MoveReview
          v-if="feedback"
          class="card p-3"
          :class="sheetVisible ? 'hidden md:flex' : ''"
          :move="feedback"
          :fill="duel.fill"
        />
      </div>

      <aside class="flex flex-col gap-3">
      <!-- Действия: на телефоне — шторка снизу, на широком экране — в колонке -->
      <Transition name="sheet">
        <div
          v-if="sheetVisible"
          class="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 px-2 md:static md:z-auto md:px-0"
        >
          <section class="mx-auto flex max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-border-default bg-surface-elevated/95 shadow-2xl backdrop-blur md:max-w-none md:rounded-xl md:shadow-sm">
            <button
              class="flex w-full cursor-pointer flex-col gap-1.5 px-4 pt-2 pb-2.5 text-left md:cursor-default md:pt-3"
              :aria-expanded="sheetOpen"
              @click="!wide && (sheetOpen = !sheetOpen)"
            >
              <span class="mx-auto h-1 w-10 rounded-full bg-border-default md:hidden" aria-hidden="true" />
              <span class="flex items-center gap-2">
                <span class="min-w-0 flex-1 truncate font-semibold">{{ duel.fill(situation.title) }}</span>
                <span v-if="timerOn" class="flex shrink-0 items-center gap-1 text-sm tabular-nums" :class="left < 2 ? 'text-red-500' : 'text-hint'">
                  <Timer class="size-4" /> {{ left.toFixed(1) }}
                </span>
                <span v-else-if="!canAct" class="text-hint flex shrink-0 items-center gap-1.5 text-xs">
                  <span class="size-2 animate-pulse rounded-full bg-[#3b5b8a]" />
                  {{ animating ? 'Идёт ход…' : `${opponent.name} выбирает…` }}
                </span>
                <component :is="sheetOpen ? ChevronDown : ChevronUp" class="size-5 shrink-0 text-content-tertiary md:hidden" />
              </span>
              <span v-if="timerOn" class="h-1 w-full overflow-hidden rounded-full bg-surface-muted">
                <span
                  class="block h-full rounded-full transition-[width] duration-100 ease-linear"
                  :class="left < 2 ? 'bg-red-500' : 'bg-primary'"
                  :style="{ width: `${(left / windowSec) * 100}%` }"
                />
              </span>
            </button>

            <div v-if="sheetOpen || wide" class="flex max-h-[38vh] flex-col gap-3 overflow-y-auto md:max-h-none border-t border-border-default px-4 pt-3 pb-4">
              <!-- Разбор прошлого хода — прямо здесь, перед следующим. На широком экране он под сценой -->
              <div v-if="feedback" class="flex flex-col gap-3 md:hidden">
                <MoveReview :move="feedback" :fill="duel.fill" :brief="!mustRead && canAct" />
              </div>
              <div class="flex-col gap-3" :class="mustRead ? 'hidden md:flex' : 'flex'">
              <p class="text-muted text-sm leading-relaxed" :class="feedback ? 'border-t border-border-default pt-3 md:border-0 md:pt-0' : ''">
                {{ duel.fill(situation.text) }}
              </p>
              <p v-if="!myTurn && canAct" class="text-xs font-medium text-primary">
                Ход противника, но он ещё не начал: можно опередить его.
              </p>
              <p v-if="!actions.length" class="text-hint py-2 text-sm">Ждите: сейчас действует {{ opponent.name }}.</p>
              <div v-for="g in grouped" :key="g.name" class="flex flex-col gap-1.5">
                <h4 class="text-hint text-[11px] font-medium tracking-wider uppercase">{{ g.name }}</h4>
                <div v-if="g.name === 'Стойка'" class="flex flex-wrap gap-1.5">
                  <button
                    v-for="o in g.list"
                    :key="o.id"
                    class="tap cursor-pointer rounded-full border border-border-default px-3 py-1 text-sm transition-colors hover:border-border-focus hover:text-primary disabled:pointer-events-none disabled:opacity-50"
                    :disabled="animating"
                    :title="hints ? duel.fill(o.why) : undefined"
                    @click="act(o)"
                  >
                    {{ o.label.replace('Перейти в ', '') }}
                  </button>
                </div>
                <div v-else class="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:grid-cols-1">
                  <button
                    v-for="o in g.list"
                    :key="o.id"
                    class="tap group flex cursor-pointer flex-col justify-center gap-1 rounded-md border border-border-default p-2.5 text-left transition-colors hover:border-border-focus hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-50"
                    :disabled="animating"
                    @click="act(o)"
                  >
                    <span class="flex items-center justify-between gap-2">
                      <span class="text-sm font-medium group-hover:text-primary">{{ o.label }}</span>
                      <span v-if="hints" class="shrink-0 rounded-full border px-2 py-0.5 text-[11px]" :class="RATING_CLASS[o.rating]">
                        {{ RATING_LABEL[o.rating] }}
                      </span>
                    </span>
                    <span v-if="hints" class="text-hint text-xs leading-snug">{{ duel.fill(o.why) }}</span>
                  </button>
                </div>
              </div>
              </div>
            </div>
            <div v-if="mustRead && sheetOpen" class="border-t border-border-default p-3 md:hidden">
              <button class="btn btn-primary w-full" @click="readMove = feedback!.n">Понятно, дальше</button>
            </div>
          </section>
        </div>
      </Transition>

        <!-- Итог -->
        <section v-if="done" class="card flex flex-col items-center gap-3 p-4 text-center">
          <Trophy
            class="size-9"
            :class="result === 'win' ? 'text-amber-500' : result === 'loss' ? 'text-[#3b5b8a]' : 'text-content-tertiary'"
          />
          <h3 class="font-serif text-xl font-semibold">
            {{ result === 'win' ? 'Победа' : result === 'loss' ? `${opponent.name} попадает` : 'Обоюдное попадание' }}
          </h3>
          <p class="text-muted text-sm">
            Ваши решения: <b class="text-content">{{ score ?? '—' }}<template v-if="score !== null">%</template></b>
            · общий счёт {{ record.win }}–{{ record.loss }}<template v-if="record.double"> ({{ record.double }} обоюдных)</template>
          </p>
          <!-- Связь с учёбой: что упустили — уже в повторении -->
          <div v-if="lesson?.missed.length" class="flex w-full flex-col gap-2 rounded-md bg-surface-muted p-3 text-left text-sm">
            <span class="font-medium">Добавлено в повторение</span>
            <ul class="flex flex-col gap-1.5">
              <li v-for="m in lesson.missed" :key="m.id" class="flex flex-wrap items-center gap-2">
                <TermChip :id="m.id" />
                <span v-if="m.versus" class="text-hint text-xs">против {{ guardLabel(m.versus) }}</span>
              </li>
            </ul>
            <RouterLink
              :to="{ name: RouteName.QuizPage, query: { terms: lesson.missed.map((m) => m.id).join(',') } }"
              class="btn btn-ghost mt-1 border border-border-default"
            >
              <GraduationCap class="size-4" /> Повторить сейчас
            </RouterLink>
          </div>
          <p v-if="lesson?.shown.length" class="text-hint text-xs">
            Засчитано в карту мастерства: {{ lesson.shown.map((id) => termName(id)).join(', ') }}
          </p>
          <div class="flex flex-wrap justify-center gap-2">
            <button v-if="!ranked" class="btn-ghost border border-border-default" @click="again"><RefreshCw class="size-4" /> Ещё раз</button>
            <button class="btn-ghost border border-border-default" :disabled="replayOpen" @click="replayOpen = true">
              <Film class="size-4" /> Повтор
            </button>
          </div>
          <slot name="after" :result="result" :next="nextBout" />
        </section>

        <!-- Журнал -->
        <section v-if="history.length" class="card flex flex-col gap-1.5 p-3">
          <h4 class="text-hint text-xs font-medium tracking-wider uppercase">Ход поединка</h4>
          <ol class="flex flex-col gap-1.5 text-sm">
            <li v-for="(m, i) in history" :key="i" class="flex items-start gap-2">
              <span class="mt-1.5 size-2 shrink-0 rounded-full" :class="m.side === 'red' ? 'bg-red-700' : 'bg-[#3b5b8a]'" />
              <span class="flex flex-1 flex-wrap items-center gap-x-2">
                <span>{{ m.option.label }}</span>
                <RouterLink
                  v-if="m.option.technique && termName(m.option.technique)"
                  :to="termLink(m.option.technique)"
                  class="text-hint inline-flex items-center gap-1 text-xs hover:text-primary"
                >
                  <BookOpen class="size-3" /> {{ termName(m.option.technique) }}
                </RouterLink>
              </span>
            </li>
          </ol>
        </section>
      </aside>
    </div>

    <!-- Место под шторкой на телефоне, чтобы она не закрывала конец страницы -->
    <div v-if="sheetVisible" class="h-[45vh] md:hidden" aria-hidden="true" />
  </div>
</template>

<style scoped>
.speech-enter-active,
.speech-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}
.speech-enter-from {
  opacity: 0;
  transform: translateY(4px) scale(0.98);
}
.speech-leave-to {
  opacity: 0;
}
@media (max-width: 767px) {
  .sheet-enter-active,
  .sheet-leave-active {
    transition: transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .sheet-enter-from,
  .sheet-leave-to {
    transform: translateY(110%);
  }
}
</style>
