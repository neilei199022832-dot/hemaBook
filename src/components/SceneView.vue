<script lang="ts">
import { shallowRef, type Component } from 'vue'

/** Загруженный 3D-компонент — общий для всех сцен: следующая сразу открывается в 3D, без кадра в SVG */
const Canvas3D = shallowRef<Component>()
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import type { Scene } from '@/fencing/types'
import { useSettingsStore } from '@/stores/settings'
import { TriangleAlert } from 'lucide-vue-next'
import SceneCanvas from '@/components/SceneCanvas.vue'

/**
 * Выбор отрисовки: «Быстро» — SVG, «Детально» — 3D на Three.js.
 * 3D-модуль грузится лениво, только когда нужен. Маленькие превью (allow3d = false)
 * всегда в SVG: у браузера ограничено число одновременных WebGL-холстов.
 */
const props = withDefaults(
  defineProps<{ scene: Scene; time: number; trail?: boolean; allow3d?: boolean; chain?: boolean; paths?: boolean }>(),
  { trail: true, allow3d: true, chain: false, paths: false }
)

const { detailed } = storeToRefs(useSettingsStore())

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
const webgl = hasWebGL()

/** Модель рыцаря не загрузилась; переключатель 3D пробует ещё раз */
const failed = ref(false)
watch(detailed, () => (failed.value = false))
const want3d = computed(() => detailed.value && props.allow3d && webgl && !failed.value)

watch(
  want3d,
  async (w) => {
    if (w && !Canvas3D.value) {
      const mod = await import('@/components/SceneCanvas3D.vue')
      Canvas3D.value = mod.default as Component
    }
  },
  { immediate: true }
)

// Вращение камеры не должно срабатывать как клик (пауза/запуск анимации)
let down: { x: number; y: number } | null = null
const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY })
function onClickCapture(e: MouseEvent) {
  if (want3d.value && down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) {
    e.stopPropagation()
  }
  down = null
}
</script>

<template>
  <div class="relative h-full w-full" @pointerdown="onDown" @click.capture="onClickCapture">
    <component
      :is="Canvas3D"
      v-if="want3d && Canvas3D"
      :scene="scene"
      :time="time"
      :trail="trail"
      :chain="chain"
      :paths="paths"
      @failed="failed = true"
    />
    <SceneCanvas v-else :scene="scene" :time="time" :trail="trail" :chain="chain" :paths="paths" />
    <div
      v-if="failed"
      class="pointer-events-none absolute top-2 left-2 flex items-center gap-1 rounded-full bg-surface-elevated/90 px-2 py-1 text-[11px] text-content-tertiary shadow-sm"
    >
      <TriangleAlert class="size-3.5" /> 3D не загрузилось — показан рисунок
    </div>
  </div>
</template>
