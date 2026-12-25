<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useIntersectionObserver, useResizeObserver } from '@vueuse/core'
import { Move3d, RotateCcw } from 'lucide-vue-next'
import type { Scene } from '@/fencing/types'
import { createStage, type Stage } from '@/fencing/three/stage'

/** 3D-отрисовка сцены в момент time (Three.js). Камеру можно вращать и приближать. */
const props = withDefaults(defineProps<{ scene: Scene; time: number; trail?: boolean; chain?: boolean; paths?: boolean }>(), {
  trail: true,
  chain: false,
  paths: false
})
/** Модель рыцаря не загрузилась (нет сети) — сцену покажет SVG */
const emit = defineEmits<{ failed: [] }>()

const host = ref<HTMLElement | null>(null)
const visible = ref(true)
const hintShown = ref(true)
/** Холст проявляется, когда бойцы готовы, а не мигает пустотой */
const shown = ref(false)
const modelState = ref<'loading' | 'ready' | 'error'>('loading')
let stage: Stage | null = null
let raf = 0

function loop() {
  if (stage && visible.value) {
    stage.render(props.time, props.trail, { chain: props.chain, paths: props.paths })
    if (modelState.value === 'ready') shown.value = true
  }
  raf = requestAnimationFrame(loop)
}

onMounted(() => {
  if (!host.value) return
  stage = createStage(host.value, {
    onModel: (s) => {
      modelState.value = s
      if (s === 'error') emit('failed')
    }
  })
  stage.setScene(props.scene)
  raf = requestAnimationFrame(loop)
})

watch(
  () => props.scene,
  (s) => stage?.setScene(s)
)

useResizeObserver(host, () => stage?.resize())
useIntersectionObserver(host, ([entry]) => (visible.value = entry?.isIntersecting ?? true))

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  stage?.dispose()
  stage = null
})
</script>

<template>
  <div class="relative h-full w-full" @pointerdown="hintShown = false">
    <div ref="host" class="h-full w-full transition-opacity duration-500" :class="shown ? 'opacity-100' : 'opacity-0'" />
    <!-- Модель рыцаря весит около 4 МБ: первая загрузка заметна -->
    <Transition leave-active-class="transition-opacity duration-300" leave-to-class="opacity-0">
      <div
        v-if="modelState === 'loading'"
        class="pointer-events-none absolute bottom-11 left-2 flex w-44 flex-col gap-1 rounded-lg bg-surface-elevated/90 px-2.5 py-1.5 text-[11px] text-content-tertiary shadow-sm"
      >
        Загружаю модель рыцаря…
        <span class="loading-bar h-1 rounded-full" />
      </div>
    </Transition>
    <div
      v-if="hintShown"
      class="pointer-events-none absolute top-2 left-2 flex items-center gap-1 rounded-full bg-surface-elevated/85 px-2 py-1 text-[11px] text-content-tertiary shadow-sm"
    >
      <Move3d class="size-3.5" /> Вращайте и приближайте
    </div>
    <button
      class="absolute top-2 right-2 flex size-7 cursor-pointer items-center justify-center rounded-full bg-surface-elevated/85 text-content-tertiary shadow-sm hover:text-primary"
      title="Вид по умолчанию"
      aria-label="Вид по умолчанию"
      @click.stop="stage?.resetView()"
    >
      <RotateCcw class="size-3.5" />
    </button>
  </div>
</template>
