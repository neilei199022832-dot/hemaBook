<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Camera, GraduationCap, Swords, Timer, X } from 'lucide-vue-next'
import MinutesChart from '@/components/MinutesChart.vue'
import TermChip from '@/components/TermChip.vue'
import { plural } from '@/lesson/daily'
import { RouteName } from '@/models/RouteName'
import { useJournalStore, type Training } from '@/stores/journal'

/** Журнал: тренажёр, камера и бои по дням */
const journal = useJournalStore()

const KIND = {
  trainer: { icon: Timer, label: 'Тренажёр', what: ['команда', 'команды', 'команд'] },
  camera: { icon: Camera, label: 'Камера', what: ['движение', 'движения', 'движений'] },
  duel: { icon: Swords, label: 'Бой', what: ['ход', 'хода', 'ходов'] }
} as const
const RESULT = { win: 'победа', loss: 'поражение', double: 'обоюдное' }

const chart = computed(() => journal.days(14).map((d) => ({ date: d.date, minutes: d.minutes, count: d.list.length })))
const PAGE = 14
const pages = ref(1)
/** Дни с записями, от свежих к старым */
const days = computed(() => {
  const fmt = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })
  const out: { key: string; list: Training[] }[] = []
  for (const e of [...journal.entries].reverse()) {
    const key = fmt.format(e.at)
    const last = out[out.length - 1]
    if (last?.key === key) last.list.push(e)
    else out.push({ key, list: [e] })
  }
  return out
})
const time = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })
const duration = (s: number) => (s < 60 ? `${Math.round(s)} с` : `${Math.round(s / 60)} мин`)
function details(e: Training) {
  const [one, few, many] = KIND[e.kind].what
  const parts = [duration(e.seconds), `${e.actions} ${plural(e.actions, one, few, many)}`]
  if (e.errors !== null) parts.push(e.errors ? `${e.errors} ${plural(e.errors, 'ошибка', 'ошибки', 'ошибок')}` : 'без ошибок')
  if (e.result) parts.push(RESULT[e.result])
  return parts.join(' · ')
}
function remove(e: Training) {
  if (window.confirm(`Удалить запись «${e.title}»?`)) journal.remove(e.at)
}
</script>

<template>
  <div class="mx-auto flex max-w-3xl flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Журнал тренировок</h1>
      <p class="text-muted text-sm sm:text-base">Тренажёр, камера и бои записываются сюда сами. Журнал хранится только на этом устройстве.</p>
    </header>

    <div v-if="!journal.entries.length" class="card flex flex-col items-center gap-3 p-6 text-center">
      <p class="font-semibold">Записей пока нет</p>
      <p class="text-muted text-sm">Проведите первую тренировку — она появится здесь.</p>
      <div class="flex flex-wrap justify-center gap-2">
        <RouterLink :to="{ name: RouteName.TrainerPage }" class="btn btn-primary"><Timer class="size-4" /> Тренажёр</RouterLink>
        <RouterLink :to="{ name: RouteName.TournamentPage }" class="btn btn-ghost border border-border-default"><Swords class="size-4" /> Бой</RouterLink>
      </div>
    </div>

    <template v-else>
      <section class="card flex flex-col gap-5 p-4 sm:p-5">
        <dl class="grid grid-cols-3 gap-3">
          <div>
            <dt class="text-hint text-xs">Минут за неделю</dt>
            <dd class="text-2xl font-semibold">{{ journal.week.minutes }}</dd>
          </div>
          <div>
            <dt class="text-hint text-xs">Ударов и ходов</dt>
            <dd class="text-2xl font-semibold">{{ journal.week.actions }}</dd>
          </div>
          <div>
            <dt class="text-hint text-xs">Ошибок</dt>
            <dd class="text-2xl font-semibold">{{ journal.week.errorRate === null ? '—' : `${journal.week.errorRate}%` }}</dd>
          </div>
        </dl>
        <MinutesChart :days="chart" />
      </section>

      <section v-if="journal.weakest.length" class="card flex flex-col gap-3 p-4">
        <h2 class="font-semibold">Чаще всего подводит</h2>
        <ul class="flex flex-wrap gap-2">
          <li v-for="w in journal.weakest" :key="w.id" class="flex items-center gap-1.5">
            <TermChip :id="w.id" /><span class="text-hint text-xs tabular-nums">×{{ w.times }}</span>
          </li>
        </ul>
        <RouterLink
          :to="{ name: RouteName.QuizPage, query: { terms: journal.weakest.map((w) => w.id).join(',') } }"
          class="btn btn-ghost self-start border border-border-default"
        >
          <GraduationCap class="size-4" /> Повторить их
        </RouterLink>
      </section>

      <section v-for="d in days.slice(0, pages * PAGE)" :key="d.key" class="flex flex-col gap-2">
        <h2 class="text-hint text-xs font-medium tracking-wider uppercase">{{ d.key }}</h2>
        <ul class="card divide-y divide-border-default">
          <li v-for="e in d.list" :key="e.at" class="flex items-center gap-3 py-2 pr-1 pl-4">
            <component :is="KIND[e.kind].icon" class="size-5 shrink-0 text-primary" />
            <span class="flex min-w-0 flex-1 flex-col">
              <span class="truncate font-medium">{{ KIND[e.kind].label }}: {{ e.title }}</span>
              <span class="text-muted text-sm">{{ details(e) }}</span>
            </span>
            <span class="text-hint text-xs tabular-nums">{{ time.format(e.at) }}</span>
            <button class="btn-ghost p-2 text-content-tertiary" :aria-label="`Удалить запись «${e.title}»`" title="Удалить" @click="remove(e)">
              <X class="size-4" />
            </button>
          </li>
        </ul>
      </section>
      <button v-if="days.length > pages * PAGE" class="btn btn-ghost self-center border border-border-default" @click="pages++">Показать раньше</button>
    </template>
  </div>
</template>
