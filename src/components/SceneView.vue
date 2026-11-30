<script setup lang="ts">
import { computed, shallowRef, watch, type Component, type ShallowRef } from 'vue'
import { storeToRefs } from 'pinia'
import type { Scene } from '@/fencing/types'
import { useSettingsStore } from '@/stores/settings'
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

const { detailed, experimentalModel } = storeToRefs(useSettingsStore())

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}
const webgl = hasWebGL()

const want3d = computed(() => detailed.value && props.allow3d && webgl)
const Canvas3D: ShallowRef<Component | undefined> = shallowRef()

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
  <div class="h-full w-full" @pointerdown="onDown" @click.capture="onClickCapture">
    <!-- key: при смене модели сцена пересоздаётся с другими рыцарями -->
    <component
      :is="Canvas3D"
      v-if="want3d && Canvas3D"
      :key="experimentalModel ? 'model' : 'basic'"
      :scene="scene"
      :time="time"
      :trail="trail"
      :chain="chain"
      :paths="paths"
      :model="experimentalModel"
    />
    <SceneCanvas v-else :scene="scene" :time="time" :trail="trail" :chain="chain" :paths="paths" />
  </div>
</template>
