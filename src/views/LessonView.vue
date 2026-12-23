<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, BookOpen, Check, CircleCheck, Flame, GraduationCap, ScrollText, Shield, Sword, Swords, Trophy, UsersRound, Zap } from 'lucide-vue-next'
import { useHemaStore } from '@/stores/hema'
import { LESSON_STEPS, useLessonStore } from '@/stores/lesson'
import { useMasteryStore } from '@/stores/mastery'
import { isGuard, type HemaTerm } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { scenes } from '@/fencing/scenes'
import { ATTACK_KINDS, plural, techniquesFrom, type LessonQuestion as Q } from '@/lesson/daily'
import FencingScene from '@/components/FencingScene.vue'
import TermCard from '@/components/TermCard.vue'
import TermChip from '@/components/TermChip.vue'
import MasteryRing from '@/components/MasteryRing.vue'
import LessonQuestion from '@/components/LessonQuestion.vue'
import DuelArena from '@/components/DuelArena.vue'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import { SIM_GUARDS } from '@/simulator/graph'
import { opponentForDay } from '@/simulator/opponents'
import type { DuelResult } from '@/stores/opponents'
import { feedback } from '@/composables/useFeedback'
import { timeZoneLabel } from '@/composables/useToday'

const hema = useHemaStore()
const tz = timeZoneLabel()
const ls = useLessonStore()
const mastery = useMasteryStore()
// Урок строится при открытии страницы, если на сегодня его ещё нет
ls.ensureToday()
const lesson = computed(() => ls.lesson)

const term = (id?: string) => (id ? hema.getTerm(id) : undefined)
const guard = computed(() => term(lesson.value?.guard))
const attacks = computed(() => (lesson.value?.attacks ?? []).map((id) => term(id)).filter((t): t is HemaTerm => !!t))
/** Остальные приёмы из стойки: в уроке разбираются четыре, но из неё выполняют и эти */
const moreFromGuard = computed(() => {
  const g = guard.value
  if (!g || !isGuard(g)) return []
  const inLesson = new Set(lesson.value?.attacks ?? [])
  const rest = techniquesFrom(g, hema.allTechniques).filter((t) => !inLesson.has(t.id))
  // Удары и уколы — отдельно от защит и положений в связке: те не атаки, а ответы из стойки
  return [
    { title: 'Ещё атаки из этой стойки', list: rest.filter((t) => ATTACK_KINDS.includes(t.kind)) },
    { title: 'Защиты и ответы из этой стойки', list: rest.filter((t) => !ATTACK_KINDS.includes(t.kind)) }
  ].filter((x) => x.list.length)
})
const moreCount = computed(() => moreFromGuard.value.reduce((n, x) => n + x.list.length, 0))
const counterAttack = computed(() => term(lesson.value?.counter?.attack))
const counterGuard = computed(() => term(lesson.value?.counter?.guard))
/** Атака стойки урока, на которую отвечает приём (когда ломающий приём неизвестен) */
const counterAnswers = computed(() => term(lesson.value?.counter?.answers))
const link = (t: HemaTerm) => ({ name: isGuard(t) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: t.id } })

// ── Шаги ──
const STEP_META = [
  { label: 'Стойка', icon: Shield },
  { label: 'Атаки', icon: Swords },
  { label: 'Противодействие', icon: Zap },
  { label: 'Биомеханика', icon: BookOpen },
  { label: 'Самопроверка', icon: GraduationCap },
  { label: 'Поединок', icon: Sword }
]
const reached = computed(() => ls.step)
/** Открытый шаг: по умолчанию — дальний достигнутый */
const open = ref(ls.step)
watch(reached, (n) => (open.value = n))
const go = (n: number) => {
  creditReading(open.value)
  ls.setStep(n)
  open.value = n
  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
}
const DONE = LESSON_STEPS.indexOf('done')
const DUEL = LESSON_STEPS.indexOf('duel')

// ── Вопросы ──
const answers = computed(() => ls.progress?.answers ?? {})
const isRight = (q: Q, given?: string[]) => !!given && given.length === q.correct.length && given.every((id) => q.correct.includes(id))

function useBlock(block: 'theory' | 'check') {
  const list = computed(() => lesson.value?.[block] ?? [])
  const key = (i: number) => `${block}:${i}`
  const firstOpen = () => {
    const i = list.value.findIndex((_, k) => !answers.value[key(k)])
    return i < 0 ? list.value.length - 1 : i
  }
  const idx = ref(firstOpen())
  const current = computed(() => list.value[idx.value])
  const answered = computed(() => !!answers.value[key(idx.value)])
  const allAnswered = computed(() => list.value.every((_, i) => answers.value[key(i)]))
  const right = computed(() => list.value.filter((q, i) => isRight(q, answers.value[key(i)])).length)
  const onAnswer = (ids: string[], ok: boolean) => {
    const q = current.value
    if (q) ls.answer(key(idx.value), ids, q.kind, q.subject, ok)
  }
  return { list, key, idx, current, answered, allAnswered, right, onAnswer }
}
const theory = useBlock('theory')
const check = useBlock('check')
// Сменили школу — другой урок: открыть его шаг и первые неотвеченные вопросы
watch(
  () => ls.school,
  () => {
    open.value = ls.step
    theory.idx.value = theory.list.value.findIndex((_, k) => !answers.value[theory.key(k)])
    check.idx.value = check.list.value.findIndex((_, k) => !answers.value[check.key(k)])
    if (theory.idx.value < 0) theory.idx.value = Math.max(0, theory.list.value.length - 1)
    if (check.idx.value < 0) check.idx.value = Math.max(0, check.list.value.length - 1)
  },
  { flush: 'post' }
)

function finish() {
  ls.finish(check.right.value, check.list.value.length)
  feedback('stamp')
  open.value = DUEL
  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
}

/** Ошибки урока — для блока «Повторить» */
const mistakes = computed(() => {
  const all = [
    ...theory.list.value.map((q, i) => ({ q, given: answers.value[theory.key(i)] })),
    ...check.list.value.map((q, i) => ({ q, given: answers.value[check.key(i)] }))
  ]
  return all.filter((x) => x.given && !isRight(x.q, x.given)).map((x) => x.q)
})
const lessonTerms = computed(() => [guard.value, ...attacks.value, counterAttack.value, counterGuard.value].filter((t): t is HemaTerm => !!t))
/** Пройденный шаг с теорией засчитывается как чтение его тем */
function creditReading(step: number) {
  const byStep = [[guard.value], attacks.value, [counterAttack.value, counterGuard.value]]
  for (const t of byStep[step] ?? []) if (t) mastery.read(t.id)
}
const todayScore = computed(() => ls.todayScore)

// ── Поединок дня: вы в стойке урока, противник — в той, что ей противостоит ──
const simKey = (termId?: string) => SIM_GUARDS.find((g) => g.term === termId)?.key
const duelMyGuard = computed(() => simKey(lesson.value?.guard))
const duelOppGuard = computed(() => simKey(lesson.value?.counter?.guard))
const duelOpponent = computed(() => opponentForDay(lesson.value?.date ?? '', duelOppGuard.value))
const DUEL_TEXT: Record<DuelResult, string> = { win: 'победа', loss: 'поражение', double: 'обоюдное попадание' }
function endDuel(result: DuelResult | null) {
  ls.finishDuel(result)
  feedback('stamp')
  open.value = DONE
  document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="mx-auto flex max-w-4xl flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Урок дня</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Каждый день — новая стойка: атаки из неё, чем её ломают, биомеханика и ошибки, затем самопроверка. Темы
        подбираются по вашим слабым местам: ошибкам в ответах и темам с низким процентом изучения.
        <template v-if="lesson"> {{ lesson.reason }}</template>
      </p>
    </header>

    <!-- Серия -->
    <section class="card flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
      <div class="flex items-center gap-3">
        <span
          class="flex size-12 items-center justify-center rounded-full"
          :class="ls.streak ? 'lesson-flame bg-primary-muted text-primary' : 'bg-surface-muted text-content-tertiary'"
        >
          <Flame class="size-6" />
        </span>
        <div>
          <div class="text-2xl leading-none font-semibold tabular-nums">
            {{ ls.streak }} {{ plural(ls.streak, 'день', 'дня', 'дней') }}
          </div>
          <div class="text-hint text-xs">
            {{ ls.doneToday ? 'Сегодня урок пройден' : ls.streak ? 'Пройдите урок, чтобы не прервать серию' : 'Начните серию сегодня' }}
            · рекорд {{ ls.bestStreak }}
          </div>
        </div>
      </div>
      <div
        class="ml-auto flex gap-1.5"
        aria-label="Последние 7 дней"
        :title="`Новый день начинается в полночь по времени устройства (${tz})`"
      >
        <div v-for="d in ls.week" :key="d.key" class="flex flex-col items-center gap-1">
          <span
            class="flex size-7 items-center justify-center rounded-full border text-[11px]"
            :class="[
              d.done ? 'border-primary bg-primary text-content-inverse' : 'border-border-default',
              d.today && !d.done ? 'border-dashed border-primary' : ''
            ]"
          >
            <Check v-if="d.done" class="size-3.5" />
          </span>
          <span class="text-hint text-[10px]">{{ d.day }}</span>
        </div>
      </div>
      <p class="text-hint w-full text-[11px]">Новый день — в полночь по вашему времени ({{ tz }}).</p>
    </section>

    <div v-if="!lesson || !guard" class="card text-hint p-5 text-sm">
      Для выбранной школы не нашлось стойки с атаками. Переключите школу в шапке.
    </div>

    <template v-else>
      <!-- Шаги -->
      <nav class="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" aria-label="Шаги урока">
        <button
          v-for="(s, i) in STEP_META"
          :key="s.label"
          class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors disabled:cursor-default disabled:opacity-50"
          :class="
            open === i
              ? 'border-primary bg-primary-muted text-primary'
              : i < reached
                ? 'border-border-default text-content'
                : 'border-border-default text-content-tertiary'
          "
          :disabled="i > reached"
          @click="open = i"
        >
          <CircleCheck v-if="i < reached" class="size-4 text-primary" />
          <component :is="s.icon" v-else class="size-4" />
          {{ s.label }}
        </button>
        <button
          v-if="reached >= DONE"
          class="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm"
          :class="open === DONE ? 'border-primary bg-primary-muted text-primary' : 'border-border-default'"
          @click="open = DONE"
        >
          <Trophy class="size-4" /> Итог
        </button>
      </nav>

      <Transition name="step" mode="out-in">
        <!-- 1. Стойка -->
        <section v-if="open === 0" key="guard" class="flex flex-col gap-4">
          <div class="card flex flex-col gap-4 p-4 sm:p-5">
            <div>
              <div class="text-hint text-xs font-medium tracking-wider uppercase">Стойка дня</div>
              <h2 class="font-serif text-2xl font-semibold sm:text-3xl">{{ guard.name.original }}</h2>
              <div class="text-muted">{{ guard.name.ru }}</div>
            </div>
            <FencingScene v-if="scenes[guard.id]" :scene="scenes[guard.id]" />
            <p>{{ guard.summary }}</p>
            <p v-for="(d, i) in guard.description" :key="i" class="text-muted text-sm leading-relaxed">{{ d }}</p>
            <div v-if="guard.keyPoints?.length">
              <h3 class="pb-1 text-sm font-semibold">Главное</h3>
              <ul class="flex list-disc flex-col gap-1 pl-5 text-sm">
                <li v-for="k in guard.keyPoints" :key="k">{{ k }}</li>
              </ul>
            </div>
            <div class="flex flex-wrap gap-2">
              <button class="btn btn-primary" @click="go(1)">Атаки из стойки <ArrowRight class="size-4" /></button>
              <RouterLink :to="link(guard)" class="btn btn-ghost border border-border-default">Открыть статью</RouterLink>
            </div>
          </div>
        </section>

        <!-- 2. Четыре атаки -->
        <section v-else-if="open === 1" key="attacks" class="flex flex-col gap-4">
          <p class="text-muted text-sm">
            <template v-if="moreFromGuard.length">
              Из {{ guard.name.original }} выполняют {{ attacks.length + moreCount }}
              {{ plural(attacks.length + moreCount, 'приём', 'приёма', 'приёмов') }}. Сегодня подробно — эти
              {{ attacks.length }}, где у вас больше пробелов; остальные перечислены ниже.
            </template>
            <template v-else>
              Из {{ guard.name.original }} естественно выполнять эти {{ attacks.length }}
              {{ plural(attacks.length, 'приём', 'приёма', 'приёмов') }}.
            </template>
            Наведите на карточку или пролистайте до неё на телефоне, чтобы увидеть движение.
          </p>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TermCard v-for="t in attacks" :key="t.id" :term="t" />
          </div>
          <div v-for="grp in moreFromGuard" :key="grp.title" class="flex flex-col gap-2">
            <h3 class="text-sm font-semibold">{{ grp.title }}</h3>
            <div class="flex flex-wrap gap-2">
              <TermChip v-for="t in grp.list" :key="t.id" :id="t.id" :query="{ start: guard.id }" />
            </div>
          </div>
          <button class="btn btn-primary self-start" @click="go(2)">Что противостоит стойке <ArrowRight class="size-4" /></button>
        </section>

        <!-- 3. Противодействие -->
        <section v-else-if="open === 2" key="counter" class="flex flex-col gap-4">
          <div v-if="counterAttack" class="card flex flex-col gap-4 p-4 sm:p-5">
            <div>
              <div class="text-hint text-xs font-medium tracking-wider uppercase">
                <template v-if="counterAnswers">Ответ на {{ counterAnswers.name.original }} из {{ guard.name.original }}</template>
                <template v-else>Ломает {{ guard.name.original }}</template>
              </div>
              <h2 class="font-serif text-2xl font-semibold sm:text-3xl">{{ counterAttack.name.original }}</h2>
              <div class="text-muted">{{ counterAttack.name.ru }}</div>
            </div>
            <FencingScene v-if="scenes[counterAttack.id]" :scene="scenes[counterAttack.id]" />
            <p>{{ counterAttack.summary }}</p>
            <p v-if="counterAnswers" class="text-muted text-sm leading-relaxed">
              <template v-if="isGuard(guard) && guard.brokenNote">{{ guard.brokenNote }} Зато известно, как встречают её атаку</template>
              <template v-else>Что ломает саму {{ guard.name.original }}, в учебнике не указано, зато известно, как встречают её атаку</template>
              {{ ' ' }}
              <RouterLink :to="link(counterAnswers)" class="text-primary hover:underline">{{ counterAnswers.name.original }}</RouterLink>.
              <template v-if="counterGuard">
                Противник ждёт её в стойке
                <RouterLink :to="link(counterGuard)" class="text-primary hover:underline">{{ counterGuard.name.original }}</RouterLink>
                ({{ counterGuard.name.ru }}) — увидев её, атакуйте из {{ guard.name.original }} осторожнее.
              </template>
            </p>
            <p v-else-if="counterGuard" class="text-muted text-sm leading-relaxed">
              Противник проводит {{ counterAttack.name.original }} из стойки
              <RouterLink :to="link(counterGuard)" class="text-primary hover:underline">{{ counterGuard.name.original }}</RouterLink>
              ({{ counterGuard.name.ru }}). Узнав её, вы заранее понимаете угрозу для {{ guard.name.original }}.
            </p>
            <RouterLink :to="link(counterAttack)" class="btn btn-ghost self-start border border-border-default">Открыть статью</RouterLink>
          </div>
          <div v-else class="card text-hint p-4 text-sm">
            Для {{ guard.name.original }} в учебнике не указано ни что её ломает, ни как встречают её атаки. Переходите к
            биомеханике.
          </div>
          <div v-if="counterGuard" class="flex flex-col gap-2">
            <h3 class="text-sm font-semibold">Стойка противника</h3>
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TermCard :term="counterGuard" />
            </div>
          </div>
          <button class="btn btn-primary self-start" @click="go(3)">Биомеханика и ошибки <ArrowRight class="size-4" /></button>
        </section>

        <!-- 4. Биомеханика и ошибки -->
        <section v-else-if="open === 3" key="theory" class="flex flex-col gap-4">
          <div class="flex items-center gap-3">
            <div class="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <div class="h-full rounded-full bg-primary transition-all duration-500" :style="{ width: `${((theory.idx.value + (theory.answered.value ? 1 : 0)) / Math.max(1, theory.list.value.length)) * 100}%` }" />
            </div>
            <span class="text-hint text-sm tabular-nums">{{ theory.idx.value + 1 }} / {{ theory.list.value.length }}</span>
          </div>
          <Transition name="step" mode="out-in">
            <LessonQuestion
              v-if="theory.current.value"
              :key="theory.idx.value"
              :q="theory.current.value"
              :given="answers[theory.key(theory.idx.value)]"
              @answer="theory.onAnswer"
            />
          </Transition>
          <div v-if="theory.answered.value" class="flex flex-wrap gap-2">
            <button v-if="theory.idx.value + 1 < theory.list.value.length" class="btn btn-primary" @click="theory.idx.value++">
              Дальше <ArrowRight class="size-4" />
            </button>
            <button v-else class="btn btn-primary" @click="go(4)">К самопроверке <ArrowRight class="size-4" /></button>
            <RouterLink v-if="term(theory.current.value?.subject)" :to="link(term(theory.current.value!.subject)!)" class="btn btn-ghost border border-border-default">
              Открыть статью
            </RouterLink>
          </div>
          <button v-if="!theory.list.value.length" class="btn btn-primary self-start" @click="go(4)">
            К самопроверке <ArrowRight class="size-4" />
          </button>
        </section>

        <!-- 5. Самопроверка -->
        <section v-else-if="open === 4" key="check" class="flex flex-col gap-4">
          <div class="flex items-center gap-3">
            <div class="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <div class="h-full rounded-full bg-primary transition-all duration-500" :style="{ width: `${((check.idx.value + (check.answered.value ? 1 : 0)) / Math.max(1, check.list.value.length)) * 100}%` }" />
            </div>
            <span class="text-hint text-sm tabular-nums">{{ check.idx.value + 1 }} / {{ check.list.value.length }}</span>
          </div>
          <Transition name="step" mode="out-in">
            <LessonQuestion
              v-if="check.current.value"
              :key="check.idx.value"
              :q="check.current.value"
              :given="answers[check.key(check.idx.value)]"
              @answer="check.onAnswer"
            />
          </Transition>
          <div v-if="check.answered.value" class="flex flex-wrap gap-2">
            <button v-if="check.idx.value + 1 < check.list.value.length" class="btn btn-primary" @click="check.idx.value++">
              Дальше <ArrowRight class="size-4" />
            </button>
            <button v-else-if="reached < DUEL" class="btn btn-primary" @click="finish">К поединку <Sword class="size-4" /></button>
            <button v-else class="btn btn-primary" @click="open = DUEL">К поединку <ArrowRight class="size-4" /></button>
          </div>
        </section>

        <!-- 6. Поединок -->
        <section v-else-if="open === DUEL" key="duel" class="flex flex-col gap-4">
          <div class="card flex flex-col gap-1.5 p-4">
            <div class="text-hint text-xs font-medium tracking-wider uppercase">Поединок дня</div>
            <p class="text-sm leading-relaxed">
              Проверьте урок в бою.
              <template v-if="duelMyGuard">Вы начинаете в {{ guard.name.original }}</template>
              <template v-else>Стойки {{ guard.name.original }} в поединке нет — выберите свою</template><template v-if="duelOppGuard && counterGuard">,
                {{ duelOpponent.name }} ждёт в {{ counterGuard.name.original }} — той стойке, что вы разобрали в «Противодействии»</template>.
              Подсказки к ходам по умолчанию скрыты: вспомните ответы сами.
            </p>
            <div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <RouterLink :to="{ name: RouteName.OpponentsPage }" class="flex items-center gap-1.5 text-primary hover:underline">
                <UsersRound class="size-4" /> Другие противники
              </RouterLink>
              <button v-if="reached < DONE" class="text-hint cursor-pointer hover:text-primary" @click="endDuel(null)">
                Пропустить бой →
              </button>
            </div>
          </div>
          <DuelArena :opponent="duelOpponent" :my-guard="duelMyGuard" :opp-guard="duelOppGuard">
            <template #after="{ result }">
              <button class="btn btn-primary w-full" @click="endDuel(result)">К итогу урока <ArrowRight class="size-4" /></button>
            </template>
          </DuelArena>
        </section>

        <!-- Итог -->
        <section v-else key="done" class="flex flex-col gap-4">
          <div class="card flex flex-col items-center gap-3 p-6 text-center">
            <div class="lesson-seal stamp-in flex size-24 items-center justify-center rounded-full">
              <ScrollText class="size-10" />
            </div>
            <h2 class="font-serif text-2xl font-semibold">Урок пройден</h2>
            <p v-if="todayScore" class="text-muted">
              Самопроверка: <b class="text-content">{{ todayScore.right }} из {{ todayScore.total }}</b>
            </p>
            <p class="lesson-flame-text flex items-center gap-1.5 text-lg font-semibold text-primary">
              <Flame class="size-5" /> {{ ls.streak }} {{ plural(ls.streak, 'день', 'дня', 'дней') }} подряд
            </p>
            <p v-if="ls.duelResult" class="text-muted flex items-center gap-2">
              <OpponentAvatar :opponent="duelOpponent" :size="28" />
              Поединок дня, {{ duelOpponent.name }}: <b class="text-content">{{ DUEL_TEXT[ls.duelResult] }}</b>
            </p>
            <p class="text-hint text-sm">Новый урок появится завтра — с учётом сегодняшних ошибок.</p>
          </div>

          <div v-if="mistakes.length" class="card flex flex-col gap-2 p-4">
            <h3 class="text-sm font-semibold">Повторить</h3>
            <ul class="flex flex-col gap-1.5 text-sm">
              <li v-for="(q, i) in mistakes" :key="i">
                <span class="text-hint">{{ q.prompt }}</span>
                →
                <RouterLink v-if="term(q.subject)" :to="link(term(q.subject)!)" class="text-primary hover:underline">
                  {{ term(q.subject)!.name.original }}
                </RouterLink>
              </li>
            </ul>
          </div>

          <div class="card flex flex-col gap-3 p-4">
            <h3 class="text-sm font-semibold">Изучение тем урока</h3>
            <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <li v-for="t in lessonTerms" :key="t.id">
                <RouterLink :to="link(t)" class="flex items-center gap-3 rounded-md p-1 hover:text-primary">
                  <MasteryRing :score="mastery.scoreOf(t.id)" :due="mastery.isDue(t.id)" :size="36" />
                  <span class="truncate font-medium">{{ t.name.original }}</span>
                </RouterLink>
              </li>
            </ul>
          </div>

          <div class="flex flex-wrap gap-2">
            <RouterLink :to="{ name: RouteName.QuizPage }" class="btn btn-ghost border border-border-default">
              <GraduationCap class="size-4" /> Большая самопроверка
            </RouterLink>
          </div>
        </section>
      </Transition>
    </template>
  </div>
</template>
