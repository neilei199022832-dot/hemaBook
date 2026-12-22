<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { BookOpen, Check, Eraser, ExternalLink, Link2, Pencil, Play, Save, Trash2, Undo2 } from 'lucide-vue-next'
import { useCombosStore, type SavedCombo } from '@/stores/combos'
import { useHemaStore } from '@/stores/hema'
import { SIM_GUARDS } from '@/simulator/graph'
import { fioreGuards } from '@/data/fiore'
import { storeToRefs } from 'pinia'
import { STATE_LABEL, buildCombo, nextSteps, stepById, type ComboStep } from '@/combos/steps'
import { PRESETS, type ComboPreset } from '@/combos/presets'
import FightReplay from '@/components/FightReplay.vue'
import TermChip from '@/components/TermChip.vue'

const hema = useHemaStore()
const combos = useCombosStore()
const route = useRoute()
const router = useRouter()

const { tradition } = storeToRefs(hema)
const GERMAN_GUARDS = SIM_GUARDS.map((g) => g.term)
const FIORE_GUARDS = fioreGuards.map((g) => g.id)
const ALL_GUARDS = [...GERMAN_GUARDS, ...FIORE_GUARDS]
/** Стойки выбранной школы */
const startGuards = computed(() =>
  tradition.value === 'fiore' ? FIORE_GUARDS : tradition.value ? GERMAN_GUARDS : ALL_GUARDS
)
const presets = computed(() =>
  PRESETS.filter((p) => !tradition.value || !p.traditions.length || p.traditions.includes(tradition.value))
)

const queryList = (v: unknown) => (typeof v === 'string' && v ? v.split(',') : [])
const startGuard = ref(
  typeof route.query.start === 'string' && ALL_GUARDS.includes(route.query.start) ? route.query.start : startGuards.value[0]
)
const chain = ref<string[]>(queryList(route.query.steps).filter((id) => stepById(id)))

const built = computed(() => buildCombo(startGuard.value, chain.value))
const validChain = computed(() =>
  built.value.invalidAt === null ? chain.value : chain.value.slice(0, built.value.invalidAt)
)
const options = computed(() => nextSteps(built.value.state, tradition.value))
const myOptions = computed(() => options.value.filter((s) => s.actor === 'me' && s.id !== 'reset'))
const oppOptions = computed(() => options.value.filter((s) => s.actor === 'opp'))
const resetOption = computed(() => options.value.find((s) => s.id === 'reset'))

/** Пресет, совпадающий с текущей цепочкой — показываем его описание */
const activePreset = computed(() =>
  PRESETS.find((p) => p.startGuard === startGuard.value && p.steps.join() === chain.value.join())
)

const replayKey = computed(() => `${startGuard.value}:${validChain.value.join(',')}`)

// Сменили школу — стойка другой школы сбрасывается вместе с серией
watch(tradition, () => {
  if (!startGuards.value.includes(startGuard.value)) {
    startGuard.value = startGuards.value[0]
    chain.value = []
  }
})

watch([startGuard, chain], () => {
  router.replace({
    query: { start: startGuard.value, ...(chain.value.length ? { steps: chain.value.join(',') } : {}) }
  })
}, { deep: true })

const player = ref<HTMLElement>()
const scrollToPlayer = () => player.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })

function loadPreset(p: ComboPreset) {
  startGuard.value = p.startGuard
  chain.value = [...p.steps]
  scrollToPlayer()
}
const add = (s: ComboStep) => chain.value.push(s.id)
const undo = () => chain.value.pop()
const clear = () => (chain.value = [])

const guardName = (id: string) => hema.getTerm(id)?.name.original ?? id
const stepLabel = (id: string) => stepById(id)?.label ?? id

// ── Сохранение своих связок ──
const currentSaved = computed(() =>
  validChain.value.length ? combos.find(startGuard.value, validChain.value) : undefined
)
const defaultTitle = () =>
  activePreset.value?.title ?? validChain.value.map(stepLabel).join(' → ').slice(0, 60)
const saveTitle = ref('')
const saving = ref(false)
function startSave() {
  saveTitle.value = currentSaved.value?.title ?? defaultTitle()
  saving.value = true
}
function confirmSave() {
  if (!validChain.value.length) return
  combos.save(saveTitle.value.trim() || defaultTitle(), startGuard.value, validChain.value)
  saving.value = false
}
watch(validChain, () => (saving.value = false))

function loadSaved(c: SavedCombo) {
  startGuard.value = c.startGuard
  chain.value = [...c.steps]
  scrollToPlayer()
}
const editingId = ref<string | null>(null)
const editTitle = ref('')
function startRename(c: SavedCombo) {
  editingId.value = c.id
  editTitle.value = c.title
}
function confirmRename() {
  if (editingId.value) combos.rename(editingId.value, editTitle.value)
  editingId.value = null
}
/** Удаление в два нажатия, без системного диалога */
const confirmDeleteId = ref<string | null>(null)
function removeSaved(c: SavedCombo) {
  if (confirmDeleteId.value === c.id) {
    combos.remove(c.id)
    confirmDeleteId.value = null
  } else {
    confirmDeleteId.value = c.id
    setTimeout(() => {
      if (confirmDeleteId.value === c.id) confirmDeleteId.value = null
    }, 3000)
  }
}

const copied = ref(false)
async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    copied.value = true
    setTimeout(() => (copied.value = false), 1600)
  } catch {
    /* буфер обмена недоступен — ссылка всё равно в адресной строке */
  }
}
</script>

<template>
  <div class="flex flex-col gap-10">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Связки</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Серия — это несколько действий подряд, где каждое следующее отвечает на реакцию противника. Ниже —
        известные связки из трактатов, а в конструкторе можно собрать свою: он предлагает только те
        продолжения, которые имеют смысл в текущей ситуации.
      </p>
    </header>

    <!-- Известные связки -->
    <section class="flex flex-col gap-4">
      <h2 class="font-serif text-2xl font-semibold">Известные связки</h2>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="p in presets"
          :key="p.id"
          v-reveal
          class="card flex flex-col gap-3 p-4 transition-colors"
          :class="activePreset?.id === p.id ? 'border-primary' : ''"
        >
          <div class="flex flex-col gap-1">
            <h3 class="font-semibold">{{ p.title }}</h3>
            <p class="text-muted text-sm">{{ p.summary }}</p>
          </div>
          <ol class="flex flex-wrap items-center gap-1 text-xs">
            <li
              v-for="(id, i) in p.steps"
              :key="i"
              class="flex items-center gap-1"
            >
              <span
                class="rounded-full px-2 py-0.5"
                :class="stepById(id)?.actor === 'opp' ? 'bg-[#3b5b8a]/15 text-[#3b5b8a] dark:text-sky-300' : 'bg-primary-muted text-primary'"
              >
                {{ stepLabel(id) }}
              </span>
              <span v-if="i < p.steps.length - 1" class="text-hint">→</span>
            </li>
          </ol>
          <div class="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <button class="btn btn-primary" @click="loadPreset(p)"><Play class="size-4" /> Смотреть</button>
            <a
              v-for="s in p.sources.slice(0, 1)"
              :key="s.url"
              :href="s.url"
              target="_blank"
              rel="noopener"
              class="btn btn-ghost text-xs"
              :title="s.folio"
            >
              <BookOpen class="size-4" /> {{ s.treatise }}
            </a>
            <span v-if="!p.sources.length" class="text-hint text-xs">Современная техника</span>
          </div>
        </article>
      </div>
    </section>

    <!-- Мои связки -->
    <section class="flex flex-col gap-4">
      <h2 class="font-serif text-2xl font-semibold">Мои связки</h2>
      <p v-if="!combos.saved.length" class="text-muted text-sm">
        Здесь появятся серии, которые вы сохраните в конструкторе. Они хранятся в этом браузере.
      </p>
      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="c in combos.saved"
          :key="c.id"
          v-reveal
          class="card flex flex-col gap-3 p-4 transition-colors"
          :class="currentSaved?.id === c.id ? 'border-primary' : ''"
        >
          <form v-if="editingId === c.id" class="flex gap-2" @submit.prevent="confirmRename">
            <input v-model="editTitle" class="input-base min-w-0 flex-1" maxlength="80" autofocus />
            <button type="submit" class="btn btn-primary px-2" title="Сохранить название"><Check class="size-4" /></button>
          </form>
          <div v-else class="flex items-start gap-2">
            <h3 class="flex-1 font-semibold break-words">{{ c.title }}</h3>
            <button class="btn btn-ghost px-1.5" title="Переименовать" @click="startRename(c)">
              <Pencil class="size-4" />
            </button>
          </div>
          <p class="text-hint text-xs">Из {{ guardName(c.startGuard) }} · {{ c.steps.length }} шаг.</p>
          <ol class="flex flex-wrap items-center gap-1 text-xs">
            <li v-for="(id, i) in c.steps" :key="i" class="flex items-center gap-1">
              <span
                class="rounded-full px-2 py-0.5"
                :class="stepById(id)?.actor === 'opp' ? 'bg-[#3b5b8a]/15 text-[#3b5b8a] dark:text-sky-300' : 'bg-primary-muted text-primary'"
              >
                {{ stepLabel(id) }}
              </span>
              <span v-if="i < c.steps.length - 1" class="text-hint">→</span>
            </li>
          </ol>
          <div class="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <button class="btn btn-primary" @click="loadSaved(c)"><Play class="size-4" /> Открыть</button>
            <button
              class="btn btn-ghost text-xs"
              :class="confirmDeleteId === c.id ? 'text-red-600 dark:text-red-400' : ''"
              @click="removeSaved(c)"
            >
              <Trash2 class="size-4" /> {{ confirmDeleteId === c.id ? 'Точно удалить?' : 'Удалить' }}
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Конструктор -->
    <section ref="player" class="flex scroll-mt-4 flex-col gap-4">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <h2 class="font-serif text-2xl font-semibold">Конструктор</h2>
        <button class="btn btn-ghost text-sm" :disabled="!chain.length" @click="copyLink">
          <component :is="copied ? Check : Link2" class="size-4" />
          {{ copied ? 'Ссылка скопирована' : 'Поделиться ссылкой' }}
        </button>
      </div>

      <div class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
        <!-- Плеер -->
        <div class="flex min-w-0 flex-col gap-3">
          <div v-if="activePreset" class="card flex flex-col gap-2 p-4">
            <h3 class="font-semibold">{{ activePreset.title }}</h3>
            <p class="text-sm">{{ activePreset.description }}</p>
            <ul v-if="activePreset.sources.length" class="flex flex-col gap-1 text-sm">
              <li v-for="s in activePreset.sources" :key="s.url">
                <a :href="s.url" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-primary hover:underline">
                  {{ s.treatise }}<template v-if="s.folio"> · {{ s.folio }}</template>
                  <ExternalLink class="size-3.5" />
                </a>
              </li>
            </ul>
          </div>

          <FightReplay v-if="validChain.length" :key="replayKey" :scene="built.scene" :marks="built.marks" />
          <div
            v-else
            class="card flex min-h-60 flex-col items-center justify-center gap-2 p-6 text-center"
          >
            <p class="font-semibold">Серия пока пуста</p>
            <p class="text-muted max-w-sm text-sm">
              Выберите исходную стойку и добавьте первое действие справа — или откройте одну из известных
              связок выше.
            </p>
          </div>
        </div>

        <!-- Сборка -->
        <div class="flex flex-col gap-4">
          <div class="card flex flex-col gap-2 p-4">
            <h3 class="text-sm font-semibold">Исходная стойка</h3>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="g in startGuards"
                :key="g"
                class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
                :class="
                  startGuard === g
                    ? 'border-transparent bg-primary text-white'
                    : 'border-border-default hover:border-border-focus hover:text-primary'
                "
                :title="hema.getTerm(g)?.summary"
                @click="startGuard = g"
              >
                {{ guardName(g) }}
              </button>
            </div>
          </div>

          <div class="card flex flex-col gap-3 p-4">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-sm font-semibold">Серия</h3>
              <div class="flex gap-1">
                <button class="btn btn-ghost px-2 text-xs" :disabled="!chain.length" title="Убрать последний шаг" @click="undo">
                  <Undo2 class="size-4" /> Шаг назад
                </button>
                <button class="btn btn-ghost px-2 text-xs" :disabled="!chain.length" title="Очистить" @click="clear">
                  <Eraser class="size-4" />
                </button>
              </div>
            </div>
            <ol v-if="chain.length" class="flex flex-col gap-1 text-sm">
              <li
                v-for="(id, i) in chain"
                :key="i"
                class="flex items-center gap-2 rounded-md px-2 py-1"
                :class="built.invalidAt !== null && i >= built.invalidAt ? 'line-through opacity-50' : 'bg-surface-muted'"
              >
                <span class="w-4 shrink-0 text-xs text-content-tertiary">{{ i + 1 }}</span>
                <span
                  class="size-2.5 shrink-0 rounded-full"
                  :class="stepById(id)?.actor === 'opp' ? 'bg-[#3b5b8a]' : 'bg-red-700'"
                />
                <span class="flex-1">{{ stepLabel(id) }}</span>
                <TermChip v-if="stepById(id)?.technique" :id="stepById(id)!.technique!" />
              </li>
            </ol>
            <p v-else class="text-hint text-sm">Пусто</p>
            <p class="rounded-md bg-primary-muted px-3 py-1.5 text-sm">
              Сейчас: <b>{{ STATE_LABEL[built.state] }}</b>
            </p>
            <form v-if="saving" class="flex flex-col gap-2" @submit.prevent="confirmSave">
              <label class="text-xs text-content-secondary" for="combo-title">Название серии</label>
              <div class="flex gap-2">
                <input id="combo-title" v-model="saveTitle" class="input-base min-w-0 flex-1" maxlength="80" autofocus />
                <button type="submit" class="btn btn-primary"><Save class="size-4" /> Сохранить</button>
              </div>
              <button type="button" class="btn btn-ghost self-start text-xs" @click="saving = false">Отмена</button>
            </form>
            <div v-else-if="validChain.length" class="flex flex-wrap items-center gap-2">
              <button class="btn btn-primary text-sm" @click="startSave">
                <Save class="size-4" /> {{ currentSaved ? 'Переименовать' : 'Сохранить в «Мои связки»' }}
              </button>
              <span v-if="currentSaved" class="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                <Check class="size-3.5" /> Сохранено: {{ currentSaved.title }}
              </span>
            </div>
          </div>

          <div v-if="options.length" class="card flex flex-col gap-3 p-4">
            <div v-if="myOptions.length" class="flex flex-col gap-1.5">
              <h3 class="text-sm font-semibold">Ваше действие</h3>
              <button
                v-for="s in myOptions"
                :key="s.id"
                class="flex cursor-pointer flex-col items-start gap-0.5 rounded-md border border-border-default px-3 py-2 text-left transition-colors hover:border-red-700/60 hover:bg-surface-hover"
                @click="add(s)"
              >
                <span class="text-sm font-medium">{{ s.label }}</span>
                <span class="text-muted text-xs">{{ s.hint }}</span>
              </button>
            </div>
            <div v-if="oppOptions.length" class="flex flex-col gap-1.5">
              <h3 class="text-sm font-semibold">Реакция противника</h3>
              <button
                v-for="s in oppOptions"
                :key="s.id"
                class="flex cursor-pointer flex-col items-start gap-0.5 rounded-md border border-border-default px-3 py-2 text-left transition-colors hover:border-[#3b5b8a]/60 hover:bg-surface-hover"
                @click="add(s)"
              >
                <span class="text-sm font-medium">{{ s.label }}</span>
                <span class="text-muted text-xs">{{ s.hint }}</span>
              </button>
            </div>
            <button v-if="resetOption" class="btn btn-ghost self-start text-sm" @click="add(resetOption)">
              {{ resetOption.label }}
            </button>
          </div>
          <p v-else class="text-hint text-sm">Серия закончена. Уберите шаг или начните заново.</p>
        </div>
      </div>
    </section>
  </div>
</template>
