<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import {
  ArrowRight,
  Check,
  CircleCheck,
  CircleX,
  RotateCcw,
  Settings2,
  Star,
  Trash2,
  TrendingDown,
  Trophy
} from 'lucide-vue-next'
import { useHemaStore } from '@/stores/hema'
import { answersOf, breaksAlso, otherSchool, sameLook, sameWord, worksAlso } from '@/lesson/ambiguous'
import { isGuard, type Guard, type HemaTerm, type Technique } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { scenes } from '@/fencing/scenes'
import { traditionLabels } from '@/utils/labels'
import { useMasteryStore } from '@/stores/mastery'
import { useQuizStatsStore, type KindScore, type TermScore } from '@/stores/quizStats'
import FencingScene from '@/components/FencingScene.vue'
import { feedback } from '@/composables/useFeedback'
import QuizProgressChart from '@/components/QuizProgressChart.vue'

type QType = 'animation' | 'brokenBy' | 'counters' | 'translate' | 'fromGuard'
interface Question {
  type: QType
  prompt: string
  /** Термин, о котором вопрос (для анимации и ссылки) */
  subject: HemaTerm
  options: HemaTerm[]
  /** id правильных вариантов: один, а в вопросах с несколькими ответами — все верные */
  correct: string[]
  /** Можно выбрать несколько вариантов */
  multi?: boolean
  /** Пояснение после ответа */
  explain: string
}

const TYPE_LABEL: Record<QType, string> = {
  animation: 'Узнать по анимации',
  brokenBy: 'Что ломает стойку',
  counters: 'Против чего работает',
  translate: 'Перевод термина',
  fromGuard: 'Приёмы из стойки'
}

const store = useHemaStore()
const stats = useQuizStatsStore()
const mastery = useMasteryStore()
const route = useRoute()
const router = useRouter()
/** Варианты длины теста */
const COUNTS = [5, 10, 15, 20, 30]

const shuffle = <T,>(a: T[]) => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** Тест по выбранным темам: о чём спрашиваем сейчас; null — обо всём */
let focus: string | null = null
const inFocus = (t: HemaTerm) => focus === null || t.id === focus

/** Термины выбранной школы */
const pool = computed<HemaTerm[]>(() => [...store.visibleGuards, ...store.visibleTechniques])

/** Есть ли термин в выбранной школе: верный ответ берём только из неё */
const inPool = (id: string) => pool.value.some((t) => t.id === id)

/** Варианты: правильный + три отвлекающих той же традиции, по возможности того же вида (стойка к стойке) */
function options(correct: HemaTerm, exclude: Set<string>): HemaTerm[] {
  const free = pool.value.filter((t) => t.id !== correct.id && !exclude.has(t.id) && !otherSchool(t, correct))
  const same = free.filter((t) => isGuard(t) === isGuard(correct))
  const other = free.filter((t) => isGuard(t) !== isGuard(correct))
  const wrong = [...shuffle(same), ...shuffle(other)].slice(0, 3)
  return shuffle([correct, ...wrong])
}

/** Есть ли у стойки и приёма общая школа */
const sameSchool = (g: Guard, t: Technique) => t.tradition.some((x) => g.tradition.includes(x))

/**
 * Приёмы, которые выполняются из стойки: из списка стойки и из «исходных стоек» приёмов.
 * Работа ног не считается — шаг можно сделать из любой стойки.
 */
function techniquesFrom(g: Guard): Technique[] {
  return store.visibleTechniques.filter(
    (t) => t.kind !== 'footwork' && sameSchool(g, t) && (g.techniques.includes(t.id) || t.fromGuards.includes(g.id))
  )
}

const MULTI_SHOW = 6
const MULTI_MAX_RIGHT = 4

function fromGuardQuestion(): Question | null {
  const g = pick(store.visibleGuards.filter((x) => inFocus(x) && techniquesFrom(x).length > 0))
  if (!g) return null
  const all = techniquesFrom(g)
  // Верных в списке от одного до четырёх — чтобы нельзя было угадать по количеству
  const count = Math.min(all.length, 1 + Math.floor(Math.random() * MULTI_MAX_RIGHT))
  const right = shuffle(all).slice(0, count)
  const allIds = new Set(all.map((t) => t.id))
  // Отвлекающие — приёмы той же школы, у которых известны исходные стойки, но не эта
  const wrong = shuffle(
    store.visibleTechniques.filter(
      (t) =>
        t.kind !== 'footwork' &&
        sameSchool(g, t) &&
        !allIds.has(t.id) &&
        (t.fromGuards.length > 0 || store.visibleGuards.some((x) => x.techniques.includes(t.id)))
    )
  ).slice(0, Math.max(2, MULTI_SHOW - right.length))
  if (!wrong.length) return null
  const rest = all.filter((t) => !right.includes(t))
  return {
    type: 'fromGuard',
    prompt: `Какие приёмы выполняются из стойки ${g.name.original}? Отметьте все верные.`,
    subject: g,
    options: shuffle([...right, ...wrong]),
    correct: right.map((t) => t.id),
    multi: true,
    explain:
      `Из ${g.name.original} (${g.name.ru}): ${right.map((t) => t.name.original).join(', ')}.` +
      (rest.length ? ` Ещё из неё выполняются: ${rest.map((t) => t.name.original).join(', ')}.` : '')
  }
}

function makeQuestion(type: QType): Question | null {
  const terms = pool.value.filter(inFocus)
  if (type === 'fromGuard') return fromGuardQuestion()
  if (type === 'animation') {
    const t = pick(terms.filter((x) => scenes[x.id]))
    if (!t) return null
    return {
      type,
      prompt: 'Что показано на анимации?',
      subject: t,
      options: options(t, sameLook(t.id)),
      correct: [t.id],
      explain: t.summary
    }
  }
  if (type === 'brokenBy') {
    const g = pick(store.visibleGuards.filter((x) => inFocus(x) && x.brokenBy.some(inPool)))
    if (!g) return null
    const answer = store.getTerm(pick(g.brokenBy.filter(inPool)))!
    return {
      type,
      prompt: `Что ломает стойку ${g.name.original}?`,
      subject: g,
      options: options(answer, breaksAlso(g, store.visibleTechniques)),
      correct: [answer.id],
      explain: `${answer.name.original} — ${answer.summary}`
    }
  }
  if (type === 'counters') {
    const t = pick(store.visibleTechniques.filter((x) => inFocus(x) && answersOf(x).some(inPool)))
    if (!t) return null
    const answer = store.getTerm(pick(answersOf(t).filter(inPool)))!
    return {
      type,
      prompt: `Против чего работает ${t.name.original}?`,
      subject: t,
      options: options(answer, worksAlso(t)),
      correct: [answer.id],
      explain: `${t.name.original}: ${t.summary}`
    }
  }
  const t = pick(terms)
  if (!t) return null
  return {
    type,
    prompt: `Как переводится «${t.name.original}»?`,
    subject: t,
    options: options(t, sameWord(t.id)),
    correct: [t.id],
    explain: t.summary
  }
}

// ── Ход квиза ──
const enabled = ref<Record<QType, boolean>>({ animation: true, brokenBy: true, counters: true, translate: true, fromGuard: true })
const questions = ref<Question[]>([])
const index = ref(0)
const answers = ref<(string[] | null)[]>([])
/** Отмеченные варианты в вопросе с несколькими ответами, до проверки */
const selection = ref<string[]>([])
const started = ref(false)

function start() {
  const types = (Object.keys(enabled.value) as QType[]).filter((k) => enabled.value[k])
  const qs: Question[] = []
  const used = new Set<string>()
  let guard = 0
  while (qs.length < stats.count && guard++ < 50 * stats.count) {
    const q = makeQuestion(pick(types))
    if (!q || used.has(q.type + q.subject.id)) continue
    used.add(q.type + q.subject.id)
    qs.push(q)
  }
  run(qs)
}

function run(qs: Question[]) {
  questions.value = qs
  answers.value = qs.map(() => null)
  index.value = 0
  selection.value = []
  started.value = true
}

// ── Тест по темам: повторение (?review=1) и одна статья (?t=zornhau) ──
/** Не больше стольких тем за одно повторение — чтобы не превращалось в обязаловку */
const REVIEW_MAX = 15
const ALL_TYPES = Object.keys(TYPE_LABEL) as QType[]

/** До perTerm вопросов разного вида о каждой теме */
function questionsAbout(ids: string[], perTerm: number): Question[] {
  const qs: Question[] = []
  for (const id of ids) {
    focus = id
    const own = shuffle(ALL_TYPES)
      .map((type) => makeQuestion(type))
      .filter((x): x is Question => !!x)
    qs.push(...own.slice(0, perTerm))
  }
  focus = null
  return qs
}
const dueVisible = computed(() => mastery.dueIds.filter((id) => pool.value.some((t) => t.id === id)))
function startReview() {
  const qs = questionsAbout(dueVisible.value.slice(0, REVIEW_MAX), 1)
  if (qs.length) run(shuffle(qs))
}
watch(
  () => route.query,
  (query) => {
    // При уходе со страницы адрес уже чужой (у камеры тоже есть ?t=)
    if (route.name !== RouteName.QuizPage) return
    const id = typeof query.t === 'string' ? query.t : null
    if (id && store.getTerm(id)) {
      // Тема может быть не из выбранной школы — тогда показываем все школы
      if (!pool.value.some((t) => t.id === id)) store.tradition = null
      run(questionsAbout([id], ALL_TYPES.length))
    } else if (typeof query.terms === 'string') {
      // Несколько тем — например, приёмы, упущенные в бою
      const ids = query.terms.split(',').filter((x) => store.getTerm(x))
      if (ids.some((x) => !pool.value.some((t) => t.id === x))) store.tradition = null
      const qs = questionsAbout(ids.slice(0, REVIEW_MAX), 2)
      if (!qs.length) return
      run(shuffle(qs))
    } else if (query.review) startReview()
    else return
    // Адрес чистим, чтобы «Ещё раз» и перезагрузка не запускали тест заново
    void router.replace({ query: {} })
  },
  { immediate: true }
)

const q = computed(() => questions.value[index.value])
const answered = computed(() => answers.value[index.value] !== null)
const finished = computed(() => started.value && index.value >= questions.value.length)
/** Ответ верен, только если выбраны все правильные варианты и ни одного лишнего */
function isRight(i: number) {
  const a = answers.value[i]
  const c = questions.value[i]?.correct
  return !!a && !!c && a.length === c.length && a.every((id) => c.includes(id))
}
const score = computed(() => questions.value.filter((_, i) => isRight(i)).length)
const wrong = computed(() => questions.value.filter((_, i) => !isRight(i)))

function answer(id: string) {
  if (answered.value) return
  answers.value[index.value] = [id]
  recordAnswer()
}
function toggle(id: string) {
  if (answered.value) return
  selection.value = selection.value.includes(id) ? selection.value.filter((x) => x !== id) : [...selection.value, id]
}
function check() {
  if (answered.value || !selection.value.length) return
  answers.value[index.value] = [...selection.value]
  recordAnswer()
}
/** Ответ идёт в статистику темы — стойки или приёма, о котором вопрос */
function recordAnswer() {
  const cur = q.value
  if (!cur) return
  stats.record(cur.type, cur.subject.id, isRight(index.value))
  feedback(isRight(index.value) ? 'right' : 'wrong')
}
const choose = (id: string) => (q.value?.multi ? toggle(id) : answer(id))
const next = () => {
  selection.value = []
  index.value++
}

const isCorrect = (id: string) => !!q.value?.correct.includes(id)
const isChosen = (id: string) => (answered.value ? !!answers.value[index.value]?.includes(id) : selection.value.includes(id))
/** Оформление варианта до и после ответа */
function optionClass(id: string) {
  if (!answered.value) {
    return isChosen(id)
      ? 'border-primary bg-primary-muted'
      : 'border-border-default hover:border-border-focus hover:bg-surface-hover'
  }
  if (isCorrect(id) && isChosen(id)) return 'border-emerald-500 bg-emerald-500/10'
  if (isCorrect(id)) return 'border-emerald-500 border-dashed'
  if (isChosen(id)) return 'border-red-500 bg-red-500/10'
  return 'border-border-default opacity-60'
}
const verdict = computed(() => {
  if (!answered.value) return ''
  if (isRight(index.value)) return 'Верно.'
  const a = answers.value[index.value] ?? []
  return q.value?.multi && a.some((id) => isCorrect(id)) ? 'Не совсем.' : 'Неверно.'
})

/** Для вопроса-перевода варианты — русские названия, для остальных — оригинальные */
const optionTitle = (t: HemaTerm) => (q.value?.type === 'translate' ? t.name.ru : t.name.original)
const optionSub = (t: HemaTerm) => (q.value?.type === 'translate' ? '' : t.name.ru)
const termLink = (t: HemaTerm) => ({
  name: isGuard(t) ? RouteName.GuardPage : RouteName.TechniquePage,
  params: { id: t.id }
})
// Тест закончен — сохраняем результат в историю
watch(finished, (done) => {
  if (done) stats.finishRun(score.value, questions.value.length, store.tradition ?? null)
})

// ── Виды заданий: три самых слабых и лучший ──
/** Виды заданий, которые есть сейчас, с хотя бы одним ответом */
const kindScores = computed(() => stats.scores.filter((k) => k.kind in TYPE_LABEL && k.total > 0))
/** Лучший вид — только если в нём есть верные ответы */
const best = computed<KindScore | null>(
  () =>
    [...kindScores.value].filter((k) => k.right > 0).sort((a, b) => b.rate - a.rate || b.total - a.total)[0] ??
    null
)
const weakest = computed<KindScore[]>(() =>
  [...kindScores.value]
    .filter((k) => k.kind !== best.value?.kind && k.rate < 1)
    .sort((a, b) => a.rate - b.rate || b.total - a.total)
    .slice(0, 3)
)
/** Стойки и приёмы, на которых ошибаетесь в этом виде заданий: сначала худшие */
const problems = (k: KindScore, n = 3): TermScore[] =>
  k.terms
    .filter((t) => t.right < t.total && store.getTerm(t.id))
    .sort((a, b) => a.rate - b.rate || b.total - b.right - (a.total - a.right))
    .slice(0, n)
/** Лучше всего освоенные стойки и приёмы в этом виде: без ошибок, чаще всего */
const strong = (k: KindScore, n = 3): TermScore[] =>
  k.terms
    .filter((t) => t.right === t.total && store.getTerm(t.id))
    .sort((a, b) => b.total - a.total)
    .slice(0, n)
const kindLabel = (kind: string) => TYPE_LABEL[kind as QType] ?? kind
const pct = (t: { rate: number }) => Math.round(t.rate * 100)
const avg = computed(() => {
  const r = stats.runs
  if (!r.length) return null
  return Math.round((r.reduce((s, x) => s + x.right / x.total, 0) / r.length) * 100)
})
const lastPct = computed(() => {
  const r = stats.runs[stats.runs.length - 1]
  return r ? Math.round((r.right / r.total) * 100) : null
})
function resetStats() {
  if (window.confirm('Удалить историю тестов и статистику по темам?')) stats.reset()
}

const schoolLabel = computed(() => (store.tradition ? traditionLabels[store.tradition] : 'все школы'))
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Самопроверка</h1>
      <p class="text-muted text-sm sm:text-base">
        Вопросы по учебнику: узнать приём по анимации, вспомнить, что ломает стойку, против чего работает
        приём и какие приёмы выполняются из стойки. Школа — {{ schoolLabel }} (меняется переключателем в шапке).
      </p>
    </header>

    <!-- Прогресс: график и темы. Во время теста скрыт, чтобы не отвлекать -->
    <section v-if="!started || finished" class="flex flex-col gap-4">
      <div class="card flex flex-col gap-3 p-4 sm:p-5">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 class="font-semibold">Прогресс</h2>
          <div v-if="stats.runs.length" class="text-muted flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span>Тестов: <b class="text-content">{{ stats.runs.length }}</b></span>
            <span>Последний: <b class="text-content">{{ lastPct }}%</b></span>
            <span>В среднем: <b class="text-content">{{ avg }}%</b></span>
            <button class="text-hint inline-flex cursor-pointer items-center gap-1 hover:text-red-600" @click="resetStats">
              <Trash2 class="size-3.5" /> Сбросить
            </button>
          </div>
        </div>
        <QuizProgressChart :runs="stats.runs" />
      </div>

      <div v-if="!kindScores.length" class="card text-hint p-4 text-sm">
        Здесь появятся три самых слабых вида заданий и вид, который получается лучше всего, — с
        разбивкой, какие стойки и приёмы вызывают ошибки. Пройдите тест, чтобы набрать статистику.
      </div>
      <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="k in weakest" :key="k.kind" class="card flex flex-col gap-2 p-3">
          <span class="text-hint inline-flex items-center gap-1 text-xs font-medium tracking-wider uppercase">
            <TrendingDown class="size-3.5 text-red-600" /> Слабое место
          </span>
          <span class="font-semibold">{{ kindLabel(k.kind) }}</span>
          <span class="flex flex-col gap-1">
            <span class="h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <span class="block h-full rounded-full bg-red-500" :style="{ width: `${Math.max(pct(k), 3)}%` }" />
            </span>
            <span class="text-muted text-xs">Верно {{ k.right }} из {{ k.total }} · {{ pct(k) }}%</span>
          </span>
          <div v-if="problems(k).length" class="mt-1 flex flex-col gap-1 border-t border-border-default pt-2">
            <span class="text-hint text-xs">Ошибки чаще всего:</span>
            <RouterLink
              v-for="t in problems(k)"
              :key="t.id"
              :to="termLink(store.getTerm(t.id)!)"
              class="flex items-baseline justify-between gap-2 rounded text-sm hover:text-primary"
            >
              <span class="truncate">{{ store.getTerm(t.id)?.name.original }}</span>
              <span class="text-hint shrink-0 text-xs">{{ t.right }} из {{ t.total }}</span>
            </RouterLink>
          </div>
        </div>

        <div v-if="best" class="card flex flex-col gap-2 p-3">
          <span class="text-hint inline-flex items-center gap-1 text-xs font-medium tracking-wider uppercase">
            <Star class="size-3.5 text-emerald-600" /> Получается лучше всего
          </span>
          <span class="font-semibold">{{ kindLabel(best.kind) }}</span>
          <span class="flex flex-col gap-1">
            <span class="h-1.5 overflow-hidden rounded-full bg-surface-muted">
              <span class="block h-full rounded-full bg-emerald-500" :style="{ width: `${Math.max(pct(best), 3)}%` }" />
            </span>
            <span class="text-muted text-xs">Верно {{ best.right }} из {{ best.total }} · {{ pct(best) }}%</span>
          </span>
          <div
            v-if="problems(best).length || strong(best).length"
            class="mt-1 flex flex-col gap-1 border-t border-border-default pt-2"
          >
            <span class="text-hint text-xs">{{ problems(best).length ? 'Но есть ошибки:' : 'Без ошибок:' }}</span>
            <RouterLink
              v-for="t in problems(best).length ? problems(best) : strong(best)"
              :key="t.id"
              :to="termLink(store.getTerm(t.id)!)"
              class="flex items-baseline justify-between gap-2 rounded text-sm hover:text-primary"
            >
              <span class="truncate">{{ store.getTerm(t.id)?.name.original }}</span>
              <span class="text-hint shrink-0 text-xs">{{ t.right }} из {{ t.total }}</span>
            </RouterLink>
          </div>
        </div>
        <div v-else class="card text-hint flex flex-col gap-2 p-3 text-sm">
          <span class="inline-flex items-center gap-1 text-xs font-medium tracking-wider uppercase">
            <Star class="size-3.5" /> Получается лучше всего
          </span>
          Пока ни в одном виде заданий нет верных ответов.
        </div>
        <p v-if="!weakest.length" class="text-hint self-center text-sm lg:col-span-3">
          В остальных видах заданий ошибок пока нет.
        </p>
      </div>
    </section>

    <!-- Повторение по срокам -->
    <section v-if="!started && dueVisible.length" class="card flex flex-wrap items-center justify-between gap-3 p-5">
      <div>
        <h2 class="font-semibold">Пора повторить: {{ dueVisible.length }}</h2>
        <p class="text-muted text-sm">Верный ответ поднимет процент изучения и отодвинет следующее повторение.</p>
      </div>
      <button class="btn btn-primary" @click="startReview">Повторить <ArrowRight class="size-4" /></button>
    </section>

    <!-- Старт -->
    <section v-if="!started" class="card flex flex-col gap-4 p-5">
      <h2 class="font-semibold">Типы вопросов</h2>
      <div class="flex flex-wrap gap-2">
        <label
          v-for="(label, k) in TYPE_LABEL"
          :key="k"
          class="flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors"
          :class="enabled[k] ? 'border-primary bg-primary-muted text-primary' : 'border-border-default'"
        >
          <input v-model="enabled[k]" type="checkbox" class="sr-only" />
          {{ label }}
        </label>
      </div>
      <h2 class="font-semibold">Количество вопросов</h2>
      <div class="flex flex-wrap gap-2" role="radiogroup" aria-label="Количество вопросов">
        <button
          v-for="n in COUNTS"
          :key="n"
          type="button"
          role="radio"
          :aria-checked="stats.count === n"
          class="min-w-12 tap cursor-pointer rounded-full border px-3 py-1.5 text-sm transition-colors"
          :class="stats.count === n ? 'border-primary bg-primary-muted text-primary' : 'border-border-default hover:bg-surface-hover'"
          @click="stats.count = n"
        >
          {{ n }}
        </button>
      </div>
      <button class="btn btn-primary self-start" :disabled="!Object.values(enabled).some(Boolean)" @click="start">
        Начать <ArrowRight class="size-4" />
      </button>
    </section>

    <!-- Итог -->
    <section v-else-if="finished" class="card flex flex-col gap-4 p-5">
      <div class="flex items-center gap-3">
        <Trophy class="size-8 text-primary" />
        <div>
          <div class="text-2xl font-semibold">{{ score }} из {{ questions.length }}</div>
          <div class="text-muted text-sm">
            {{ score === questions.length ? 'Без ошибок!' : score >= questions.length * 0.7 ? 'Хороший результат' : 'Есть что повторить' }}
          </div>
        </div>
      </div>
      <div v-if="wrong.length" class="flex flex-col gap-2">
        <h3 class="text-sm font-semibold">Повторить</h3>
        <ul class="flex flex-col gap-1.5">
          <li v-for="w in wrong" :key="w.type + w.subject.id" class="text-sm">
            <span class="text-hint">{{ w.prompt }}</span>
            →
            <template v-for="(id, k) in w.correct" :key="id">
              <span v-if="k">, </span>
              <RouterLink :to="termLink(store.getTerm(id)!)" class="text-primary hover:underline">
                {{ store.getTerm(id)?.name.original }}
              </RouterLink>
            </template>
          </li>
        </ul>
      </div>
      <div class="flex flex-wrap gap-2">
        <button class="btn btn-primary" @click="start"><RotateCcw class="size-4" /> Ещё раз</button>
        <button class="btn btn-ghost border border-border-default" @click="started = false">
          <Settings2 class="size-4" /> Изменить настройки
        </button>
      </div>
    </section>

    <!-- Вопрос -->
    <section v-else-if="q" class="flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <div class="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
          <div class="h-full rounded-full bg-primary transition-all" :style="{ width: `${(index / questions.length) * 100}%` }" />
        </div>
        <span class="text-hint text-sm">{{ index + 1 }} / {{ questions.length }}</span>
      </div>

      <div class="card flex flex-col gap-4 p-4 sm:p-5">
        <span class="text-hint text-xs font-medium tracking-wider uppercase">{{ TYPE_LABEL[q.type] }}</span>
        <h2 class="text-xl font-semibold">{{ q.prompt }}</h2>

        <div v-if="q.type === 'animation' && scenes[q.subject.id]" class="aspect-[16/9] overflow-hidden rounded-md bg-surface">
          <FencingScene :key="index" :scene="scenes[q.subject.id]" :active="true" compact allow3d class="h-full" />
        </div>

        <div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            v-for="o in q.options"
            :key="o.id"
            class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors"
            :class="optionClass(o.id)"
            :disabled="answered"
            :role="q.multi ? 'checkbox' : undefined"
            :aria-checked="q.multi ? isChosen(o.id) : undefined"
            @click="choose(o.id)"
          >
            <span
              v-if="q.multi"
              class="flex size-5 shrink-0 items-center justify-center rounded border"
              :class="isChosen(o.id) ? 'border-primary bg-primary text-white' : 'border-border-default'"
            >
              <Check v-if="isChosen(o.id)" class="size-3.5" />
            </span>
            <span class="flex flex-1 flex-col">
              <span class="font-medium">{{ optionTitle(o) }}</span>
              <span v-if="optionSub(o)" class="text-hint text-xs">{{ optionSub(o) }}</span>
            </span>
            <CircleCheck v-if="answered && isCorrect(o.id)" class="size-5 shrink-0 text-emerald-600" />
            <CircleX v-else-if="answered && isChosen(o.id)" class="size-5 shrink-0 text-red-600" />
          </button>
        </div>

        <div v-if="q.multi && !answered" class="flex flex-wrap items-center gap-3">
          <button class="btn btn-primary" :disabled="!selection.length" @click="check">Проверить</button>
          <span class="text-hint text-xs">Верных вариантов может быть несколько</span>
        </div>
        <p v-if="q.multi && answered && !isRight(index)" class="text-hint text-xs">
          Пунктирная зелёная рамка — верный вариант, который вы не отметили.
        </p>

        <div v-if="answered" class="flex flex-col gap-3 border-t border-border-default pt-4">
          <p class="text-sm">
            <span :class="isRight(index) ? 'text-emerald-600' : 'text-red-600'" class="font-semibold">
              {{ verdict }}
            </span>
            {{ q.explain }}
          </p>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-primary" @click="next">
              {{ index + 1 < questions.length ? 'Дальше' : 'Итог' }} <ArrowRight class="size-4" />
            </button>
            <RouterLink :to="termLink(q.multi ? q.subject : store.getTerm(q.correct[0])!)" class="btn btn-ghost border border-border-default">
              Открыть статью
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
