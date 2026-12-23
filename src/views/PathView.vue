<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRight, Check, GraduationCap, Lock } from 'lucide-vue-next'
import MasteryRing from '@/components/MasteryRing.vue'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import { isGuard } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { EXAM_BOUTS, EXAM_PASS, EXAM_QUESTIONS, RANKS } from '@/path/ranks'
import { opponentOf } from '@/simulator/opponents'
import { useHemaStore } from '@/stores/hema'
import { useMasteryStore } from '@/stores/mastery'
import { usePathStore } from '@/stores/path'

/** Прогресс: ступени, их темы и вход на экзамен */
const hema = useHemaStore()
const mastery = useMasteryStore()
const path = usePathStore()

const steps = computed(() =>
  RANKS.map((r, i) => {
    const terms = r.terms.map((id) => hema.getTerm(id)).filter((t) => !!t)
    return {
      ...r,
      n: i + 1,
      state: i < path.rank ? 'done' : i === path.rank ? 'open' : 'locked',
      when: path.passed[i] ? new Date(path.passed[i]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
      list: terms.map((t) => ({
        t,
        to: { name: isGuard(t) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: t.id } }
      })),
      fresh: terms.filter((t) => !mastery.scoreOf(t.id)).length,
      foe: opponentOf(r.opponent)
    }
  })
)
const started = computed(() => path.exam?.rank === path.rank && (path.phase === 'questions' || path.phase === 'fight'))
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Прогресс</h1>
      <p class="text-muted text-sm sm:text-base">
        Сейчас вы — <b class="text-content">{{ path.title.toLowerCase() }}</b>. На каждой ступени свои темы и экзамен:
        {{ EXAM_QUESTIONS }} вопросов, из них {{ EXAM_PASS }} верно, и бой, где хватит одной победы в {{ EXAM_BOUTS }} схватках.
      </p>
      <p class="text-hint text-xs">Путь идёт по немецкой традиции: Лихтенауэр, на последней ступени — и дополнительные стойки, в основном по Мейеру. Названия ступеней придуманы для учебника.</p>
    </header>

    <ol class="flex flex-col gap-3">
      <li
        v-for="s in steps"
        :key="s.n"
        class="card flex flex-col gap-3 p-4"
        :class="s.state === 'open' ? 'border-primary' : s.state === 'locked' ? 'opacity-70' : ''"
      >
        <div class="flex items-start gap-3">
          <span
            class="flex size-10 shrink-0 items-center justify-center rounded-full font-semibold"
            :class="s.state === 'done' ? 'lesson-seal' : s.state === 'open' ? 'bg-primary text-content-inverse' : 'bg-surface-muted text-content-tertiary'"
          >
            <Check v-if="s.state === 'done'" class="size-5" />
            <Lock v-else-if="s.state === 'locked'" class="size-4" />
            <template v-else>{{ s.n }}</template>
          </span>
          <div class="min-w-0 flex-1">
            <h2 class="font-serif text-xl font-semibold">{{ s.title }}</h2>
            <p class="text-muted text-sm">{{ s.text }}</p>
            <p v-if="s.when" class="text-hint text-xs">Сдано {{ s.when }}</p>
          </div>
        </div>

        <!-- Темы: у пройденной ступени свёрнуты -->
        <details :open="s.state === 'open'" class="text-sm">
          <summary class="tap flex cursor-pointer items-center text-content-secondary hover:text-primary">
            Темы ступени: {{ s.list.length }}
          </summary>
          <ul class="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
            <li v-for="{ t, to } in s.list" :key="t.id">
              <RouterLink :to="to" class="tap flex items-center gap-2.5 rounded-md px-1 py-1 hover:text-primary">
                <MasteryRing :score="mastery.scoreOf(t.id)" :due="mastery.isDue(t.id)" :size="32" />
                <span class="min-w-0 truncate">
                  <span class="font-medium">{{ t.name.original }}</span>
                  <span class="text-hint"> · {{ t.name.ru }}</span>
                </span>
              </RouterLink>
            </li>
          </ul>
        </details>

        <div v-if="s.state === 'open'" class="flex flex-wrap items-center gap-3 border-t border-border-default pt-3">
          <span v-if="s.foe" class="flex min-w-0 flex-1 basis-56 items-center gap-2.5 text-sm">
            <OpponentAvatar :opponent="s.foe" :size="40" />
            <span class="min-w-0">
              На экзамене — {{ s.foe.name }}.
              <span class="text-hint block text-xs">
                {{ s.fresh ? `Сначала стоит открыть темы: ещё не читали ${s.fresh}` : 'Все темы ступени вы уже открывали' }}
              </span>
            </span>
          </span>
          <RouterLink :to="{ name: RouteName.ExamPage }" class="btn btn-primary max-sm:w-full">
            <GraduationCap class="size-4" /> {{ started ? 'Продолжить экзамен' : 'Сдавать экзамен' }} <ArrowRight class="size-4" />
          </RouterLink>
        </div>
      </li>
    </ol>
  </div>
</template>
