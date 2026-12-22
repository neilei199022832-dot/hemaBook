<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeft, ArrowRight, Medal, RotateCcw, Sword } from 'lucide-vue-next'
import DuelArena from '@/components/DuelArena.vue'
import LessonQuestion from '@/components/LessonQuestion.vue'
import TermChip from '@/components/TermChip.vue'
import { feedback } from '@/composables/useFeedback'
import { RouteName } from '@/models/RouteName'
import { EXAM_BOUTS, RANKS } from '@/path/ranks'
import { opponentOf } from '@/simulator/opponents'
import type { DuelResult } from '@/stores/opponents'
import { usePathStore } from '@/stores/path'

/** Экзамен на следующую ступень: вопросы, затем бой */
const path = usePathStore()
// Сданный экзамен показываем, пока не уйдут со страницы; иначе — начинаем или продолжаем
if (path.phase !== 'failed') path.startExam()

const exam = computed(() => path.exam)
const rank = computed(() => (exam.value ? RANKS[exam.value.rank] : null))
const foe = computed(() => opponentOf(rank.value?.opponent))

/** Открытый вопрос: первый без ответа, но после ответа остаёмся на нём до «Дальше» */
const idx = ref(Math.min(exam.value?.answers.length ?? 0, (exam.value?.questions.length ?? 1) - 1))
const q = computed(() => exam.value?.questions[idx.value])
const given = computed(() => exam.value?.answers[idx.value])
const last = computed(() => idx.value + 1 >= (exam.value?.questions.length ?? 0))

/** Темы, на которых ошиблись, — их советуем повторить */
const weak = computed(() => {
  const e = exam.value
  if (!e) return []
  return [
    ...new Set(
      e.questions
        .filter((x, i) => {
          const a = e.answers[i]
          return a && !(a.length === x.correct.length && a.every((id) => x.correct.includes(id)))
        })
        .map((x) => x.subject)
    )
  ]
})
const top = () => document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' })

function toFight() {
  path.toFight()
  top()
}
/** Последняя схватка засчитывается кнопкой: сначала дать рассмотреть её итог */
const pending = ref<DuelResult | null>(null)
function closeBout(next: () => void) {
  const r = pending.value
  if (!r) return
  pending.value = null
  path.bout(r)
  if (path.phase === 'fight') next()
  else {
    if (path.phase === 'passed') feedback('stamp')
    top()
  }
}
function retry() {
  path.startExam()
  idx.value = 0
  top()
}
watch(exam, (e) => e && (idx.value = Math.min(idx.value, e.questions.length - 1)))
</script>

<template>
  <div class="mx-auto flex max-w-4xl flex-col gap-5">
    <RouterLink :to="{ name: RouteName.PathPage }" class="tap text-hint flex w-fit items-center gap-1 text-sm hover:text-primary">
      <ArrowLeft class="size-4" /> Прогресс
    </RouterLink>

    <div v-if="!exam || !rank" class="card flex flex-col items-center gap-3 p-6 text-center">
      <Medal class="size-10 text-primary" />
      <h1 class="font-serif text-2xl font-semibold">Все ступени пройдены</h1>
      <p class="plain text-muted text-sm">Экзаменов больше нет. Держать форму помогут повторение и турнирная лестница.</p>
      <RouterLink :to="{ name: RouteName.TournamentPage }" class="btn btn-primary">К лестнице <ArrowRight class="size-4" /></RouterLink>
    </div>

    <template v-else>
      <header v-if="path.phase === 'questions' || path.phase === 'fight'" class="flex flex-col gap-1">
        <h1 class="font-serif text-2xl font-semibold sm:text-3xl">Экзамен: {{ rank.title.toLowerCase() }}</h1>
        <p class="plain text-muted text-sm">
          <template v-if="path.phase === 'questions'">Нужно {{ path.need }} верных ответов из {{ exam.questions.length }}. Потом — бой.</template>
          <template v-else>
            Вопросы сданы: {{ path.right }} из {{ exam.questions.length }}. Схватка {{ exam.bouts.length + 1 }} из {{ EXAM_BOUTS }}: победите хотя бы в одной.
          </template>
        </p>
      </header>

      <!-- Вопросы -->
      <section v-if="path.phase === 'questions' && q" class="flex flex-col gap-4">
        <div class="flex items-center gap-3">
          <div class="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
            <div class="h-full rounded-full bg-primary transition-all duration-500" :style="{ width: `${(exam.answers.length / exam.questions.length) * 100}%` }" />
          </div>
          <span class="text-hint text-sm tabular-nums">{{ idx + 1 }} / {{ exam.questions.length }} · верно {{ path.right }}</span>
        </div>
        <LessonQuestion :key="idx" :q="q" :given="given" @answer="path.answer" />
        <button v-if="given && !last" class="btn btn-primary self-start max-sm:w-full" @click="idx++">Дальше <ArrowRight class="size-4" /></button>
        <button v-else-if="given" class="btn btn-primary self-start max-sm:w-full" @click="toFight">
          <template v-if="path.right >= path.need"><Sword class="size-4" /> К бою</template>
          <template v-else>К итогу <ArrowRight class="size-4" /></template>
        </button>
      </section>

      <!-- Бой -->
      <DuelArena v-else-if="path.phase === 'fight' && foe" :opponent="foe" ranked @finished="pending = $event">
        <template #after="{ next }">
          <button class="btn btn-primary w-full" @click="closeBout(next)">
            {{ pending === 'win' || exam.bouts.length + 1 >= EXAM_BOUTS ? 'К итогу экзамена' : 'Следующая схватка' }}
            <ArrowRight class="size-4" />
          </button>
        </template>
      </DuelArena>

      <!-- Итог -->
      <section v-else class="card flex flex-col items-center gap-3 p-6 text-center">
        <template v-if="path.phase === 'passed'">
          <div class="lesson-seal stamp-in flex size-24 items-center justify-center rounded-full"><Medal class="size-10" /></div>
          <h1 class="font-serif text-2xl font-semibold">Экзамен сдан: {{ rank.title.toLowerCase() }}</h1>
          <p class="plain text-muted text-sm">Вопросы: {{ path.right }} из {{ exam.questions.length }}. Бой выигран в схватке {{ exam.bouts.length }}.</p>
          <RouterLink :to="{ name: RouteName.PathPage }" class="btn btn-primary">К следующей ступени <ArrowRight class="size-4" /></RouterLink>
        </template>
        <template v-else>
          <h1 class="font-serif text-2xl font-semibold">Пока не сдано</h1>
          <p class="plain text-muted text-sm">
            <template v-if="path.right < path.need">Верно {{ path.right }} из {{ exam.questions.length }}, а нужно {{ path.need }}.</template>
            <template v-else>Вопросы сданы, но ни одной схватки из {{ EXAM_BOUTS }} выиграть не удалось.</template>
            Пересдавать можно сколько угодно, вопросы каждый раз новые.
          </p>
          <div v-if="weak.length" class="flex w-full flex-col gap-2">
            <span class="text-hint text-xs font-medium tracking-wider uppercase">Повторите перед пересдачей</span>
            <div class="flex flex-wrap justify-center gap-2"><TermChip v-for="id in weak" :key="id" :id="id" /></div>
          </div>
          <div class="flex flex-wrap justify-center gap-2">
            <RouterLink v-if="weak.length" :to="{ name: RouteName.QuizPage, query: { terms: weak.join(',') } }" class="btn btn-ghost border border-border-default">
              Проверить себя
            </RouterLink>
            <button class="btn btn-primary" @click="retry"><RotateCcw class="size-4" /> Пересдать</button>
          </div>
        </template>
      </section>
    </template>
  </div>
</template>
