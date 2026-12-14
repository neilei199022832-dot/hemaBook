<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useMediaQuery } from '@vueuse/core'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { useHemaStore } from '@/stores/hema'
import { isGuard, type HemaTerm } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { kindOrder } from '@/utils/labels'
import { markNavDirection } from '@/composables/useSwipeNav'

/**
 * Соседние стойки или приёмы — в том же порядке, что и в списках «Стойки» и «Техника».
 * Кнопки внизу статьи; на телефоне то же самое делает свайп (см. TermDetails).
 */
const props = defineProps<{ term: HemaTerm }>()
const store = useHemaStore()
const router = useRouter()
const touch = useMediaQuery('(hover: none)')

const isFiore = (t: HemaTerm) => t.tradition.length === 1 && t.tradition[0] === 'fiore'
const sequence = computed<HemaTerm[]>(() => {
  if (isGuard(props.term)) {
    const g = store.visibleGuards
    return [...g.filter((x) => x.primary), ...g.filter((x) => !x.primary && !isFiore(x)), ...g.filter((x) => !x.primary && isFiore(x))]
  }
  return kindOrder.flatMap((k) => store.techniquesByKind(k))
})
const index = computed(() => sequence.value.findIndex((t) => t.id === props.term.id))
const prev = computed(() => (index.value > 0 ? sequence.value[index.value - 1] : undefined))
const next = computed(() => (index.value >= 0 ? sequence.value[index.value + 1] : undefined))

const link = (t: HemaTerm) => ({ name: isGuard(t) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: t.id } })

function go(dir: 'prev' | 'next') {
  const t = dir === 'prev' ? prev.value : next.value
  if (!t) return
  markNavDirection(dir)
  void router.push(link(t))
}

defineExpose({ go })
</script>

<template>
  <nav v-if="prev || next" class="flex flex-col gap-2 border-t border-border-default pt-4" aria-label="Соседние статьи">
    <div class="grid grid-cols-2 gap-3">
      <RouterLink
        v-if="prev"
        :to="link(prev)"
        class="group flex items-center gap-2 rounded-lg border border-border-default p-3 transition-colors hover:border-border-focus hover:bg-surface-hover"
        @click="markNavDirection('prev')"
      >
        <ChevronLeft class="size-5 shrink-0 text-primary transition-transform group-hover:-translate-x-1" />
        <span class="flex min-w-0 flex-col">
          <span class="text-hint text-xs">Назад</span>
          <span class="truncate font-medium">{{ prev.name.original }}</span>
        </span>
      </RouterLink>
      <span v-else />
      <RouterLink
        v-if="next"
        :to="link(next)"
        class="group flex items-center justify-end gap-2 rounded-lg border border-border-default p-3 text-right transition-colors hover:border-border-focus hover:bg-surface-hover"
        @click="markNavDirection('next')"
      >
        <span class="flex min-w-0 flex-col">
          <span class="text-hint text-xs">Дальше</span>
          <span class="truncate font-medium">{{ next.name.original }}</span>
        </span>
        <ChevronRight class="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
      </RouterLink>
    </div>
    <p v-if="touch" class="text-hint text-center text-xs">Листайте пальцем влево и вправо, чтобы перейти к соседней статье</p>
  </nav>
</template>
