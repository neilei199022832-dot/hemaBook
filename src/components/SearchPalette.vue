<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { onKeyStroke } from '@vueuse/core'
import { ArrowRight, BookOpen, Hand, ListOrdered, Search, Shield, Swords, X } from 'lucide-vue-next'
import { useHemaStore } from '@/stores/hema'
import { isGuard } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { GRIPS } from '@/data/grips'
import { PRESETS } from '@/combos/presets'
import { kindLabels, traditionLabels } from '@/utils/labels'

/** Поиск по всему учебнику: Ctrl+K или «/» */
const open = defineModel<boolean>('open', { default: false })

const store = useHemaStore()
const router = useRouter()
const query = ref('')
const active = ref(0)
const input = ref<HTMLInputElement>()

type Kind = 'guard' | 'technique' | 'grip' | 'combo' | 'page'
interface Item {
  key: string
  kind: Kind
  title: string
  subtitle: string
  hint?: string
  /** Тексты для поиска: названия весят больше описаний */
  names: string[]
  text: string
  to: RouteLocationRaw
}

const ICON = { guard: Shield, technique: Swords, grip: Hand, combo: ListOrdered, page: BookOpen }
const KIND_LABEL: Record<Kind, string> = {
  guard: 'Стойка',
  technique: 'Техника',
  grip: 'Хват',
  combo: 'Связка',
  page: 'Раздел'
}

const PAGES: Item[] = [
  ['Стойки', 'Все стойки школ', RouteName.GuardsPage],
  ['Техника', 'Удары, уколы, защиты, связка', RouteName.TechniquesPage],
  ['Связки', 'Серии атак и конструктор', RouteName.CombosPage],
  ['Хваты', 'Как держать меч', RouteName.GripsPage],
  ['Стратегия', 'Против защитника, агрессора, финтёра…', RouteName.StrategyPage],
  ['Эмулятор боя', 'Пошаговый поединок', RouteName.SimulatorPage],
  ['Противники', 'Бой с ИИ: защитник, агрессор, финтёр, мастер…', RouteName.OpponentsPage],
  ['Урок дня', 'Стойка дня, атаки, ошибки и серия', RouteName.LessonPage],
  ['Карта мастерства', 'Что освоено, а что пора повторить', RouteName.MasteryPage],
  ['Самопроверка', 'Квиз по анимациям и связям', RouteName.QuizPage],
  ['Сравнение школ', 'Лихтенауэр и Мейер против Фиоре', RouteName.ComparePage],
  ['Фазы и дистанция', 'Zufechten, Krieg, zogho largo и stretto; зоны дистанции', RouteName.DistancePage],
  ['Четыре зоны', 'Vier Blößen, «четыре отверстия»: куда бить, что закрывает', RouteName.OpeningsPage],
  ['Проверка техники', 'Камера измеряет локти, шаг и наклон в момент удара', RouteName.CameraPage],
  ['Тренажёр реакции', 'Команды и реакция на действия противника с озвучкой', RouteName.TrainerPage]
].map(([title, subtitle, name]) => ({
  key: `page:${name}`,
  kind: 'page' as const,
  title,
  subtitle,
  names: [title],
  text: subtitle,
  to: { name }
}))

const items = computed<Item[]>(() => [
  ...[...store.allGuards, ...store.allTechniques].map((t) => ({
    key: t.id,
    kind: (isGuard(t) ? 'guard' : 'technique') as Kind,
    title: t.name.original,
    subtitle: t.name.ru,
    hint: [isGuard(t) ? 'Стойка' : kindLabels[t.kind], t.tradition.map((x) => traditionLabels[x]).join(', ')].join(' · '),
    names: [t.name.original, t.name.ru, ...(t.name.aliases ?? [])],
    text: [t.summary, ...t.description].join(' '),
    to: { name: isGuard(t) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: t.id } }
  })),
  ...GRIPS.map((g) => ({
    key: `grip:${g.id}`,
    kind: 'grip' as Kind,
    title: g.name.original,
    subtitle: g.name.ru,
    names: [g.name.original, g.name.ru, g.short],
    text: g.summary,
    to: { name: RouteName.GripsPage, hash: `#${g.id}` }
  })),
  ...PRESETS.map((p) => ({
    key: `combo:${p.id}`,
    kind: 'combo' as Kind,
    title: p.title,
    subtitle: p.summary,
    names: [p.title],
    text: p.description,
    to: { name: RouteName.CombosPage, query: { start: p.startGuard, steps: p.steps.join(',') } }
  })),
  ...PAGES
])

/** Без регистра, ё = е, без диакритики (Mühle = Muhle) */
const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')

const indexed = computed(() =>
  items.value.map((it) => ({ it, names: it.names.map(norm), text: norm(it.text) }))
)

const results = computed(() => {
  const q = norm(query.value.trim())
  if (!q) return PAGES
  const words = q.split(/\s+/)
  return indexed.value
    .map(({ it, names, text }) => {
      let score = 0
      for (const w of words) {
        let s = 0
        if (names.some((n) => n === w)) s = 6
        else if (names.some((n) => n.startsWith(w) || n.includes(` ${w}`))) s = 4
        else if (names.some((n) => n.includes(w))) s = 3
        else if (text.includes(w)) s = 1
        if (!s) return null
        score += s
      }
      return { it, score }
    })
    .filter((x): x is { it: Item; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map((x) => x.it)
})

watch(results, () => (active.value = 0))
watch(open, async (o) => {
  if (!o) return
  query.value = ''
  await nextTick()
  input.value?.focus()
})

function go(it?: Item) {
  if (!it) return
  open.value = false
  router.push(it.to)
}

const typing = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement | null
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}
onKeyStroke(
  (e) => (e.key === 'k' || e.key === 'K' || e.key === 'л' || e.key === 'Л') && (e.ctrlKey || e.metaKey),
  (e) => {
    e.preventDefault()
    open.value = !open.value
  }
)
onKeyStroke('/', (e) => {
  if (open.value || typing(e)) return
  e.preventDefault()
  open.value = true
})

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    active.value = Math.min(results.value.length - 1, active.value + 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    active.value = Math.max(0, active.value - 1)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    go(results.value[active.value])
  } else if (e.key === 'Escape') {
    open.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-3 pt-[10vh] backdrop-blur-sm"
      @click.self="open = false"
    >
      <div class="card flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden p-0 shadow-xl">
        <div class="flex items-center gap-2 border-b border-border-default px-4">
          <Search class="size-5 shrink-0 text-content-tertiary" />
          <input
            ref="input"
            v-model="query"
            class="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-content-tertiary"
            placeholder="Стойка, удар, хват, связка…"
            aria-label="Поиск"
            @keydown="onKey"
          />
          <button class="btn-ghost p-1.5" aria-label="Закрыть" @click="open = false">
            <X class="size-4" />
          </button>
        </div>
        <ul class="custom-scrollbar overflow-y-auto p-2">
          <li v-if="!results.length" class="text-hint px-3 py-6 text-center text-sm">Ничего не найдено</li>
          <li v-for="(it, i) in results" :key="it.key">
            <button
              class="flex w-full cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-left"
              :class="i === active ? 'bg-primary-muted' : 'hover:bg-surface-hover'"
              @mouseenter="active = i"
              @click="go(it)"
            >
              <component :is="ICON[it.kind]" class="size-4 shrink-0 text-primary" />
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate font-medium">{{ it.title }}</span>
                <span class="text-hint truncate text-xs">{{ it.subtitle }}</span>
              </span>
              <span class="text-hint hidden shrink-0 text-xs sm:inline">{{ it.hint ?? KIND_LABEL[it.kind] }}</span>
              <ArrowRight v-if="i === active" class="size-4 shrink-0 text-primary" />
            </button>
          </li>
        </ul>
        <div class="text-hint hidden gap-4 border-t border-border-default px-4 py-2 text-xs sm:flex">
          <span>↑↓ — выбор</span><span>Enter — открыть</span><span>Esc — закрыть</span>
        </div>
      </div>
    </div>
  </Teleport>
</template>
