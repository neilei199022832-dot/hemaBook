<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RouterLink } from 'vue-router'
import { BookOpen, Film, Lightbulb, RefreshCw, Repeat, Shield, Trophy } from 'lucide-vue-next'
import FencingScene from '@/components/FencingScene.vue'
import FightReplay from '@/components/FightReplay.vue'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import { useDuelStore } from '@/stores/simulator'
import { useOpponentsStore, type DuelResult } from '@/stores/opponents'
import { useHemaStore } from '@/stores/hema'
import { RATING_LABEL, SIM_GUARDS } from '@/simulator/graph'
import { characterOf } from '@/simulator/characters'
import { eventOfMove, lineOf, type LineEvent, type Opponent } from '@/simulator/opponents'
import type { GuardName } from '@/fencing/poses'
import type { Rating } from '@/simulator/types'
import { RouteName } from '@/models/RouteName'

/**
 * Бой с противником-ИИ: вы — красный, противник ходит сам по своему характеру и комментирует бой.
 * Используется в уроке дня и на странице противника.
 */
const props = defineProps<{ opponent: Opponent; myGuard?: GuardName; oppGuard?: GuardName }>()
const emit = defineEmits<{ finished: [result: DuelResult] }>()

const duel = useDuelStore()
const records = useOpponentsStore()
const hema = useHemaStore()
const { showHints, startGuards, started, state, options, history, scene, sceneKey, animating, actorSide, isOver, winner, lastMove, fight, redStarts } =
  storeToRefs(duel)

const RATING_CLASS: Record<Rating, string> = {
  best: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40',
  good: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/40',
  risky: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40',
  bad: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40'
}

const character = computed(() => characterOf(props.opponent.character))

// ── Реплики ──
const speech = ref('')
const say = (ev: LineEvent) => (speech.value = lineOf(props.opponent, ev, speech.value))
/** Результат текущего боя уже записан */
let recorded = false

function start() {
  duel.setup({
    guards: { red: props.myGuard ?? startGuards.value.red, blue: props.oppGuard ?? props.opponent.guard },
    character: props.opponent.character
  })
  recorded = false
  replayOpen.value = false
  say('intro')
}
onMounted(start)
watch(() => [props.opponent.id, props.myGuard, props.oppGuard], start)

function again() {
  duel.reset()
  recorded = false
  replayOpen.value = false
  say('intro')
}
function swapStarter() {
  duel.swapSides()
  recorded = false
  say('intro')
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
  emit('finished', result.value)
})

const myTurn = computed(() => actorSide.value === 'red' && !isOver.value)
const feedback = computed(() => {
  const m = [...history.value].reverse().find((x) => x.side === 'red')
  if (!m) return null
  return { ...m, isBest: m.best.some((b) => b.id === m.option.id) }
})
const score = computed(() => duel.scoreOf('red'))

const guardTerm = (term: string) => hema.getGuard(term)
const guardLabel = (key: GuardName) => {
  const g = SIM_GUARDS.find((x) => x.key === key)
  return g ? (guardTerm(g.term)?.name.original ?? key) : key
}
const termName = (id?: string) => (id ? hema.getTerm(id)?.name.original : undefined)
const termLink = (id: string) => ({ name: hema.getGuard(id) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id } })

const replayOpen = ref(false)
const record = computed(() => records.recordOf(props.opponent.id))
</script>

<template>
  <div class="flex flex-col gap-4">
    <!-- Противник и его реплика -->
    <div class="flex items-start gap-3">
      <OpponentAvatar :opponent="opponent" :size="64" class="shadow-sm" />
      <div class="flex min-w-0 flex-1 flex-col gap-1.5">
        <div class="flex flex-wrap items-baseline gap-x-2">
          <span class="font-serif text-lg font-semibold">{{ opponent.name }}</span>
          <span class="text-hint text-xs">{{ opponent.title }} · {{ character.name.toLowerCase() }}</span>
        </div>
        <Transition name="speech" mode="out-in">
          <p
            v-if="speech"
            :key="speech"
            class="speech relative w-fit max-w-full rounded-2xl rounded-tl-sm border border-border-default bg-surface-muted px-3 py-2 text-sm italic"
          >
            «{{ speech }}»
          </p>
        </Transition>
      </div>
    </div>

    <!-- Перед боем: ваша стойка и кто начинает -->
    <div v-if="!started" class="card flex flex-col gap-3 p-3 text-sm">
      <div class="flex flex-col gap-2">
        <span class="text-hint flex items-center gap-1.5"><Shield class="size-4" /> Ваша стойка</span>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="g in SIM_GUARDS"
            :key="g.key"
            class="cursor-pointer rounded-full border px-3 py-1 transition-colors"
            :class="startGuards.red === g.key ? 'border-transparent bg-red-700 text-white' : 'border-border-default hover:border-border-focus hover:text-primary'"
            :title="guardTerm(g.term)?.summary"
            @click="duel.setGuard('red', g.key)"
          >
            {{ guardTerm(g.term)?.name.original }}
          </button>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span class="text-hint">{{ opponent.name }} стоит в {{ guardLabel(startGuards.blue) }}</span>
        <button class="btn-ghost border border-border-default px-2.5 py-1 text-sm" @click="swapStarter">
          <Repeat class="size-4" /> Начинает: {{ redStarts ? 'вы' : opponent.name }}
        </button>
        <label class="flex cursor-pointer items-center gap-2">
          <input v-model="showHints" type="checkbox" class="size-4 accent-[var(--primary)]" />
          <Lightbulb class="size-4 text-content-tertiary" /> Подсказки
        </label>
      </div>
    </div>

    <div class="grid gap-4 md:grid-cols-[1fr_340px]">
      <!-- Сцена -->
      <div class="flex flex-col gap-3">
        <div v-if="replayOpen && done" class="card p-3">
          <div class="mb-2 flex items-center justify-between">
            <span class="flex items-center gap-2 font-semibold"><Film class="size-4 text-primary" /> Повтор боя</span>
            <button class="btn-ghost px-2 py-1 text-sm" @click="replayOpen = false">Закрыть</button>
          </div>
          <FightReplay :scene="fight.scene" :marks="fight.marks" />
        </div>
        <div v-else class="card relative p-2 sm:p-3">
          <FencingScene :key="sceneKey" :scene="scene" :active="true" once @finished="duel.onAnimationEnd()" />
          <div class="text-hint mt-1 flex justify-between px-1 text-xs">
            <span class="flex items-center gap-1.5"><span class="size-2 rounded-full bg-red-700" /> Вы</span>
            <span class="flex items-center gap-1.5">{{ opponent.name }} <span class="size-2 rounded-full bg-[#3b5b8a]" /></span>
          </div>
        </div>

        <!-- Разбор вашего хода -->
        <div v-if="feedback" class="card flex flex-col gap-2 p-3 text-sm">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-semibold">{{ feedback.option.label }}</span>
            <span class="rounded-full border px-2 py-0.5 text-xs" :class="RATING_CLASS[feedback.option.rating]">
              {{ RATING_LABEL[feedback.option.rating] }}
            </span>
          </div>
          <p class="text-muted leading-relaxed">{{ duel.fill(feedback.option.why) }}</p>
          <div v-if="!feedback.isBest" class="rounded-md bg-surface-muted p-2.5">
            <div class="mb-1 flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
              <Lightbulb class="size-4" /> Лучше было бы:
            </div>
            <div v-for="b in feedback.best" :key="b.id" class="mt-1">
              <span class="font-medium">{{ b.label }}</span>
              <span class="text-muted"> — {{ duel.fill(b.why) }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Ход или итог -->
      <aside class="flex flex-col gap-3">
        <section v-if="!isOver" class="card flex flex-col gap-2 p-3">
          <h3 class="leading-snug font-semibold">{{ duel.fill(state.title) }}</h3>
          <p class="text-muted text-sm leading-relaxed">{{ duel.fill(state.text) }}</p>
          <div v-if="!myTurn" class="text-hint flex items-center gap-2 py-3 text-sm">
            <span class="size-2 animate-pulse rounded-full bg-[#3b5b8a]" /> {{ opponent.name }} выбирает действие…
          </div>
          <template v-else>
            <button
              v-for="o in options"
              :key="o.id"
              class="group flex cursor-pointer flex-col gap-1 rounded-md border border-border-default p-2.5 text-left transition-colors hover:border-border-focus hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-60"
              :disabled="animating"
              @click="duel.choose(o.id)"
            >
              <span class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium group-hover:text-primary">{{ o.label }}</span>
                <span v-if="showHints" class="shrink-0 rounded-full border px-2 py-0.5 text-[11px]" :class="RATING_CLASS[o.rating]">
                  {{ RATING_LABEL[o.rating] }}
                </span>
              </span>
              <span v-if="showHints" class="text-hint text-xs leading-snug">{{ duel.fill(o.why) }}</span>
            </button>
          </template>
        </section>

        <section v-else-if="done" class="card flex flex-col items-center gap-3 p-4 text-center">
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
          <div class="flex flex-wrap justify-center gap-2">
            <button class="btn-ghost border border-border-default" @click="again"><RefreshCw class="size-4" /> Ещё раз</button>
            <button class="btn-ghost border border-border-default" :disabled="replayOpen" @click="replayOpen = true">
              <Film class="size-4" /> Повтор
            </button>
          </div>
          <slot name="after" :result="result" />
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
</style>
