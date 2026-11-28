<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { BookOpen, ExternalLink, GraduationCap, X } from 'lucide-vue-next'
import FencingScene from '@/components/FencingScene.vue'
import GripChip from '@/components/GripChip.vue'
import type { Scene } from '@/fencing/types'
import type { FightOption, Rating } from '@/simulator/types'
import { RATING_LABEL } from '@/simulator/graph'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'

const props = defineProps<{
  option: FightOption
  scene: Scene
  /** Показывать оценку и объяснение (выключено в режиме самопроверки) */
  showHints: boolean
  /** popover — рядом с кнопкой (мышь), sheet — нижняя панель (телефон) */
  mode: 'popover' | 'sheet'
  anchor?: DOMRect | null
  fill: (text: string) => string
}>()

const emit = defineEmits<{ choose: []; close: []; enter: []; leave: [] }>()

const hema = useHemaStore()

const RATING_CLASS: Record<Rating, string> = {
  best: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40',
  good: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/40',
  risky: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40',
  bad: 'bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/40'
}

const term = computed(() => (props.option.technique ? hema.getTerm(props.option.technique) : undefined))
const source = computed(() => term.value?.sources.find((s) => s.url))
const termRoute = computed(() =>
  term.value
    ? {
        name: hema.getGuard(term.value.id) ? RouteName.GuardPage : RouteName.TechniquePage,
        params: { id: term.value.id }
      }
    : null
)
const steps = computed(() => props.scene.frames.map((f) => f.caption).filter(Boolean) as string[])

const WIDTH = 380
const HEIGHT = 480

/** Позиция рядом с кнопкой: слева от панели вариантов, а если места нет — под кнопкой */
const style = computed(() => {
  const a = props.anchor
  if (props.mode !== 'popover' || !a) return {}
  const vw = window.innerWidth
  const vh = window.innerHeight
  let left = a.left - WIDTH - 12
  let top = Math.min(Math.max(8, a.top - 80), vh - HEIGHT - 8)
  if (left < 8) {
    left = Math.min(Math.max(8, a.left), vw - WIDTH - 8)
    top = a.bottom + 8 + HEIGHT > vh ? Math.max(8, a.top - HEIGHT - 8) : a.bottom + 8
  }
  return { left: `${left}px`, top: `${top}px`, width: `${WIDTH}px` }
})
</script>

<template>
  <Teleport to="body">
    <!-- Затемнение для нижней панели -->
    <div v-if="mode === 'sheet'" class="fixed inset-0 z-50 bg-black/40" @click="emit('close')" />

    <div
      class="fixed z-50 flex flex-col gap-3 overflow-y-auto border border-border-default bg-surface-elevated p-4 text-content shadow-2xl"
      :class="
        mode === 'sheet'
          ? 'inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom))]'
          : 'max-h-[calc(100vh-16px)] rounded-xl'
      "
      :style="style"
      role="dialog"
      :aria-label="option.label"
      @mouseenter="emit('enter')"
      @mouseleave="emit('leave')"
    >
      <div v-if="mode === 'sheet'" class="mx-auto -mt-1 h-1 w-10 rounded-full bg-border-default" />

      <div class="flex items-start justify-between gap-2">
        <div class="flex flex-col gap-1">
          <span class="font-semibold leading-snug">{{ option.label }}</span>
          <span
            v-if="showHints"
            class="w-fit rounded-full border px-2 py-0.5 text-xs"
            :class="RATING_CLASS[option.rating]"
          >
            {{ RATING_LABEL[option.rating] }}
          </span>
        </div>
        <button
          v-if="mode === 'sheet'"
          class="btn-ghost -mr-2 -mt-1 p-2"
          aria-label="Закрыть"
          @click="emit('close')"
        >
          <X class="size-5" />
        </button>
      </div>

      <div class="overflow-hidden rounded-lg bg-surface">
        <FencingScene :scene="scene" :active="true" compact class="aspect-[16/9]" />
      </div>

      <ol v-if="steps.length" class="flex flex-col gap-1 text-sm">
        <li v-for="(c, i) in steps" :key="i" class="flex gap-2">
          <span class="w-4 shrink-0 font-semibold text-primary">{{ i + 1 }}</span>
          <span class="text-content-secondary">{{ c }}</span>
        </li>
      </ol>

      <p v-if="showHints" class="rounded-md bg-surface-muted p-2.5 text-sm leading-relaxed">
        {{ fill(option.why) }}
      </p>
      <p v-else-if="term" class="text-muted text-sm leading-relaxed">{{ term.summary }}</p>

      <div v-if="term?.grips?.length" class="flex flex-wrap items-center gap-1.5">
        <span class="text-hint text-xs">Хват:</span>
        <GripChip v-for="(g, i) in term.grips" :key="g.id" :use="g" :primary="i === 0" />
      </div>

      <div v-if="term" class="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
        <RouterLink
          v-if="termRoute"
          :to="termRoute"
          class="text-hint inline-flex items-center gap-1 hover:text-primary"
          @click="emit('close')"
        >
          <GraduationCap class="size-3.5" /> {{ term.name.original }} в учебнике
        </RouterLink>
        <a
          v-if="source"
          :href="source.url"
          target="_blank"
          rel="noopener"
          class="text-hint inline-flex items-center gap-1 hover:text-primary"
        >
          <BookOpen class="size-3.5" /> {{ source.folio ?? source.treatise }}
          <ExternalLink class="size-3" />
        </a>
      </div>

      <button v-if="mode === 'sheet'" class="btn-primary mt-1 w-full" @click="emit('choose')">
        Выбрать этот ход
      </button>
    </div>
  </Teleport>
</template>
