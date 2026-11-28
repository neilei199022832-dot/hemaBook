<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { onClickOutside, useMediaQuery } from '@vueuse/core'
import { ArrowRight, Hand } from 'lucide-vue-next'
import type { GripUse } from '@/models/hema'
import { getGrip } from '@/data/grips'
import { RouteName } from '@/models/RouteName'
import GripIllustration from '@/components/GripIllustration.vue'

/** Метка хвата: при наведении (или нажатии на телефоне) показывает рисунок и описание */
const props = defineProps<{ use: GripUse; primary?: boolean }>()

const grip = computed(() => getGrip(props.use.id))
const touch = useMediaQuery('(hover: none)')

const chip = ref<HTMLElement | null>(null)
const tip = ref<HTMLElement | null>(null)
const open = ref(false)
const pos = ref({ left: 0, top: 0, above: true })

const WIDTH = 320
const HEIGHT = 300
let timer: ReturnType<typeof setTimeout> | undefined

function place() {
  const r = chip.value!.getBoundingClientRect()
  const left = Math.min(Math.max(8, r.left + r.width / 2 - WIDTH / 2), window.innerWidth - WIDTH - 8)
  const above = r.top > HEIGHT + 16
  pos.value = { left, top: above ? r.top - 8 : r.bottom + 8, above }
}
function show(delay = 250) {
  clearTimeout(timer)
  timer = setTimeout(() => {
    place()
    open.value = true
  }, delay)
}
function hide(delay = 150) {
  clearTimeout(timer)
  timer = setTimeout(() => (open.value = false), delay)
}
function cancel() {
  clearTimeout(timer)
}
function onClick() {
  if (!touch.value) return
  if (open.value) open.value = false
  else show(0)
}

onClickOutside(tip, () => touch.value && (open.value = false), { ignore: [chip] })
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <button
    ref="chip"
    type="button"
    class="inline-flex cursor-help items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors"
    :class="
      primary
        ? 'border-border-focus bg-primary-muted text-primary'
        : 'border-border-default text-content-secondary hover:border-border-focus hover:text-primary'
    "
    :aria-expanded="open"
    @mouseenter="!touch && show()"
    @mouseleave="!touch && hide()"
    @focus="show(0)"
    @blur="hide()"
    @click="onClick"
  >
    <Hand class="size-3.5" />
    {{ grip.short }}
    <span v-if="use.note" class="text-hint hidden text-xs sm:inline">· {{ use.note }}</span>
  </button>

  <Teleport to="body">
    <Transition
      enter-from-class="opacity-0 translate-y-1"
      leave-to-class="opacity-0"
      enter-active-class="transition duration-150"
      leave-active-class="transition duration-100"
    >
      <div
        v-if="open"
        ref="tip"
        role="tooltip"
        class="fixed z-50 flex flex-col gap-2 rounded-xl border border-border-default bg-surface-elevated p-3 text-content shadow-2xl"
        :style="{
          left: `${pos.left}px`,
          top: `${pos.top}px`,
          width: `${WIDTH}px`,
          transform: pos.above ? 'translateY(-100%)' : undefined
        }"
        @mouseenter="cancel"
        @mouseleave="hide()"
      >
        <div class="rounded-lg bg-white p-1">
          <GripIllustration :grip="use.id" />
        </div>
        <div>
          <div class="font-semibold">{{ grip.name.original }}</div>
          <div class="text-hint text-xs">{{ grip.name.ru }}</div>
        </div>
        <p class="text-muted text-sm leading-snug">{{ grip.summary }}</p>
        <p v-if="use.note" class="text-sm"><span class="text-hint">В этом приёме:</span> {{ use.note }}</p>
        <RouterLink
          :to="{ name: RouteName.GripsPage, hash: `#${use.id}` }"
          class="inline-flex w-fit items-center gap-1 text-xs text-primary hover:underline"
          @click="open = false"
        >
          Все хваты <ArrowRight class="size-3" />
        </RouterLink>
      </div>
    </Transition>
  </Teleport>
</template>
