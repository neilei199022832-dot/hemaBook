<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useIntersectionObserver, useResizeObserver } from '@vueuse/core'
import { Move3d, RotateCcw } from 'lucide-vue-next'
import type { Scene } from '@/fencing/types'
import { createStage, type Stage } from '@/fencing/three/stage'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'

/** 3D-отрисовка сцены в момент time (Three.js). Камеру можно вращать и приближать. */
const props = withDefaults(defineProps<{ scene: Scene; time: number; trail?: boolean; chain?: boolean; paths?: boolean; model?: boolean }>(), {
  trail: true,
  chain: false,
  paths: false,
  model: false
})

// Смена флажка пересоздаёт этот компонент (key в SceneView), а prop model задаёт модель новой сцены
const { experimentalModel } = storeToRefs(useSettingsStore())
const host = ref<HTMLElement | null>(null)
const visible = ref(true)
const hintShown = ref(true)
let stage: Stage | null = null
let raf = 0

function loop() {
  if (stage && visible.value) stage.render(props.time, props.trail, { chain: props.chain, paths: props.paths })
  raf = requestAnimationFrame(loop)
}

onMounted(() => {
  if (!host.value) return
  stage = createStage(host.value, { model: props.model })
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
    <div ref="host" class="h-full w-full" />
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
    <!-- Экспериментальная модель рыцаря: в шапке места нет, поэтому флажок на самой 3D-сцене -->
    <label
      class="absolute bottom-2 left-2 flex h-7 cursor-pointer items-center gap-1.5 rounded-full bg-surface-elevated/85 px-2.5 text-[11px] whitespace-nowrap text-content-tertiary shadow-sm hover:text-primary"
      title="Экспериментальная модель рыцаря из Blender (≈2 МБ). Выключено — простая модель"
      @click.stop
      @pointerdown.stop
    >
      <input v-model="experimentalModel" type="checkbox" class="size-3.5 cursor-pointer accent-[var(--color-primary)]" />
      Новая модель
    </label>
  </div>
</template>
