<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, CircleCheck, CircleX, RotateCcw, Trophy } from 'lucide-vue-next'
import { useHemaStore } from '@/stores/hema'
import { isGuard, type HemaTerm } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { scenes } from '@/fencing/scenes'
import { traditionLabels } from '@/utils/labels'
import FencingScene from '@/components/FencingScene.vue'

type QType = 'animation' | 'brokenBy' | 'counters' | 'translate'
interface Question {
  type: QType
  prompt: string
  /** Термин, о котором вопрос (для анимации и ссылки) */
  subject: HemaTerm
  options: HemaTerm[]
  correct: string
  /** Пояснение после ответа */
  explain: string
}

const TYPE_LABEL: Record<QType, string> = {
  animation: 'Узнать по анимации',
  brokenBy: 'Что ломает стойку',
  counters: 'Против чего работает',
  translate: 'Перевод термина'
}

const store = useHemaStore()
const COUNT = 10

const shuffle = <T,>(a: T[]) => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]

/** Термины выбранной школы */
const pool = computed<HemaTerm[]>(() => [...store.visibleGuards, ...store.visibleTechniques])

/** Варианты: правильный + три отвлекающих, по возможности того же вида (стойка к стойке) */
function options(correct: HemaTerm, exclude: Set<string>): HemaTerm[] {
  const same = pool.value.filter((t) => t.id !== correct.id && !exclude.has(t.id) && isGuard(t) === isGuard(correct))
  const other = pool.value.filter((t) => t.id !== correct.id && !exclude.has(t.id) && isGuard(t) !== isGuard(correct))
  const wrong = [...shuffle(same), ...shuffle(other)].slice(0, 3)
  return shuffle([correct, ...wrong])
}

function makeQuestion(type: QType): Question | null {
  const terms = pool.value
  if (type === 'animation') {
    const t = pick(terms.filter((x) => scenes[x.id]))
    if (!t) return null
    return {
      type,
      prompt: 'Что показано на анимации?',
      subject: t,
      options: options(t, new Set()),
      correct: t.id,
      explain: t.summary
    }
  }
  if (type === 'brokenBy') {
    const g = pick(store.visibleGuards.filter((x) => x.brokenBy.some((id) => store.getTerm(id))))
    if (!g) return null
    const answer = store.getTerm(pick(g.brokenBy.filter((id) => store.getTerm(id))))!
    return {
      type,
      prompt: `Что ломает стойку ${g.name.original}?`,
      subject: g,
      options: options(answer, new Set(g.brokenBy.filter((id) => id !== answer.id))),
      correct: answer.id,
      explain: `${answer.name.original} — ${answer.summary}`
    }
  }
  if (type === 'counters') {
    const t = pick(store.visibleTechniques.filter((x) => x.counters.some((id) => store.getTerm(id))))
    if (!t) return null
    const answer = store.getTerm(pick(t.counters.filter((id) => store.getTerm(id))))!
    return {
      type,
      prompt: `Против чего работает ${t.name.original}?`,
      subject: t,
      options: options(answer, new Set([...t.counters.filter((id) => id !== answer.id), t.id])),
      correct: answer.id,
      explain: `${t.name.original}: ${t.summary}`
    }
  }
  const t = pick(terms)
  if (!t) return null
  return {
    type,
    prompt: `Как переводится «${t.name.original}»?`,
    subject: t,
    options: options(t, new Set()),
    correct: t.id,
    explain: t.summary
  }
}

// ── Ход квиза ──
const enabled = ref<Record<QType, boolean>>({ animation: true, brokenBy: true, counters: true, translate: true })
const questions = ref<Question[]>([])
const index = ref(0)
const answers = ref<(string | null)[]>([])
const started = ref(false)

function start() {
  const types = (Object.keys(enabled.value) as QType[]).filter((k) => enabled.value[k])
  const qs: Question[] = []
  const used = new Set<string>()
  let guard = 0
  while (qs.length < COUNT && guard++ < 200) {
    const q = makeQuestion(pick(types))
    if (!q || used.has(q.type + q.subject.id)) continue
    used.add(q.type + q.subject.id)
    qs.push(q)
  }
  questions.value = qs
  answers.value = qs.map(() => null)
  index.value = 0
  started.value = true
}

const q = computed(() => questions.value[index.value])
const answered = computed(() => answers.value[index.value] !== null)
const finished = computed(() => started.value && index.value >= questions.value.length)
const score = computed(() => answers.value.filter((a, i) => a === questions.value[i]?.correct).length)
const wrong = computed(() => questions.value.filter((x, i) => answers.value[i] !== x.correct))

function answer(id: string) {
  if (answered.value) return
  answers.value[index.value] = id
}
const next = () => index.value++

/** Для вопроса-перевода варианты — русские названия, для остальных — оригинальные */
const optionTitle = (t: HemaTerm) => (q.value?.type === 'translate' ? t.name.ru : t.name.original)
const optionSub = (t: HemaTerm) => (q.value?.type === 'translate' ? '' : t.name.ru)
const termLink = (t: HemaTerm) => ({
  name: isGuard(t) ? RouteName.GuardPage : RouteName.TechniquePage,
  params: { id: t.id }
})
const schoolLabel = computed(() => (store.tradition ? traditionLabels[store.tradition] : 'все школы'))
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Самопроверка</h1>
      <p class="text-muted text-sm sm:text-base">
        {{ COUNT }} вопросов по учебнику: узнать приём по анимации, вспомнить, что ломает стойку и против чего работает
        приём. Школа — {{ schoolLabel }} (меняется переключателем в шапке).
      </p>
    </header>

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
            <RouterLink :to="termLink(store.getTerm(w.correct)!)" class="text-primary hover:underline">
              {{ store.getTerm(w.correct)?.name.original }}
            </RouterLink>
          </li>
        </ul>
      </div>
      <button class="btn btn-primary self-start" @click="start"><RotateCcw class="size-4" /> Ещё раз</button>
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
          <FencingScene :key="index" :scene="scenes[q.subject.id]" :active="true" compact class="h-full" />
        </div>

        <div class="grid gap-2 sm:grid-cols-2">
          <button
            v-for="o in q.options"
            :key="o.id"
            class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors"
            :class="
              !answered
                ? 'border-border-default hover:border-border-focus hover:bg-surface-hover'
                : o.id === q.correct
                  ? 'border-emerald-500 bg-emerald-500/10'
                  : o.id === answers[index]
                    ? 'border-red-500 bg-red-500/10'
                    : 'border-border-default opacity-60'
            "
            :disabled="answered"
            @click="answer(o.id)"
          >
            <span class="flex flex-1 flex-col">
              <span class="font-medium">{{ optionTitle(o) }}</span>
              <span v-if="optionSub(o)" class="text-hint text-xs">{{ optionSub(o) }}</span>
            </span>
            <CircleCheck v-if="answered && o.id === q.correct" class="size-5 shrink-0 text-emerald-600" />
            <CircleX v-else-if="answered && o.id === answers[index]" class="size-5 shrink-0 text-red-600" />
          </button>
        </div>

        <div v-if="answered" class="flex flex-col gap-3 border-t border-border-default pt-4">
          <p class="text-sm">
            <span :class="answers[index] === q.correct ? 'text-emerald-600' : 'text-red-600'" class="font-semibold">
              {{ answers[index] === q.correct ? 'Верно.' : 'Неверно.' }}
            </span>
            {{ q.explain }}
          </p>
          <div class="flex flex-wrap gap-2">
            <button class="btn btn-primary" @click="next">
              {{ index + 1 < questions.length ? 'Дальше' : 'Итог' }} <ArrowRight class="size-4" />
            </button>
            <RouterLink :to="termLink(store.getTerm(q.correct)!)" class="btn btn-ghost border border-border-default">
              Открыть статью
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
