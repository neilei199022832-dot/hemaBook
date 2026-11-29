<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { Pause, Play, Snail } from 'lucide-vue-next'
import type { Scene } from '@/fencing/types'
import { samplePose } from '@/fencing/timeline'
import SceneView from '@/components/SceneView.vue'
import { timeOfFrame } from '@/fencing/timeline'

const props = withDefaults(
  defineProps<{
    scene: Scene
    /** Внешнее управление проигрыванием (например, наведение на всю карточку) */
    active?: boolean
    /** Компактный режим для карточек: без подписей и кнопок */
    compact?: boolean
    /** Проиграть один раз и остановиться на последнем кадре (эмулятор боя) */
    once?: boolean
    /** Сразу запустить проигрывание (например, после выбора исходной стойки) */
    autoplay?: boolean
  }>(),
  { active: undefined, compact: false, once: false, autoplay: false }
)

const emit = defineEmits<{ finished: [] }>()


/** Сенсорный экран без наведения */
const touch = useMediaQuery('(hover: none)')
const hovered = ref(false)
const tapped = ref(props.autoplay)
const slow = ref(false)
const playing = computed(() => props.active ?? (hovered.value || tapped.value))

const posterTime = computed(() => timeOfFrame(props.scene, props.scene.poster ?? 0))
/** Конец однократного проигрывания: последний кадр плюс его выдержка */
const onceEnd = computed(() => {
  const f = props.scene.frames
  return timeOfFrame(props.scene, f.length - 1) + (f[f.length - 1].hold ?? 0.45)
})
const time = ref(posterTime.value)

let raf = 0
let last = 0
const tick = (now: number) => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  time.value += dt * (slow.value ? 0.4 : 1)
  if (props.once && time.value >= onceEnd.value) {
    time.value = onceEnd.value
    emit('finished')
    return
  }
  raf = requestAnimationFrame(tick)
}

watch(
  playing,
  (on) => {
    cancelAnimationFrame(raf)
    if (on) {
      time.value = 0
      last = performance.now()
      raf = requestAnimationFrame(tick)
    } else {
      time.value = posterTime.value
    }
  },
  { immediate: true }
)
watch(
  () => props.scene,
  () => {
    if (!playing.value) time.value = posterTime.value
  }
)
onBeforeUnmount(() => cancelAnimationFrame(raf))

const steps = computed(() =>
  props.scene.frames.map((f, i) => ({ i, caption: f.caption })).filter((s) => s.caption)
)
const current = computed(() =>
  playing.value ? samplePose(props.scene, time.value).frame : (props.scene.poster ?? 0)
)

defineExpose({ slow })
</script>

<template>
  <div class="flex flex-col gap-3">
    <div
      class="relative cursor-pointer select-none"
      :class="compact ? 'h-full' : 'aspect-[16/9]'"
      @mouseenter="hovered = true"
      @mouseleave="hovered = false"
      @click="active === undefined && (tapped = !tapped)"
    >
      <SceneView :scene="scene" :time="time" :trail="playing" :allow3d="!compact" />

      <div
        v-if="!playing && !once && !(compact && touch)"
        class="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-surface-elevated/90 px-2 py-1 text-xs text-content-tertiary shadow-sm"
      >
        <Play class="size-3" /> {{ touch ? 'нажмите' : compact ? 'наведите' : 'наведите или нажмите' }}
      </div>
    </div>

    <div v-if="!compact" class="flex flex-col gap-3">
      <ol class="flex min-h-9 flex-col gap-1.5">
        <li
          v-for="(s, n) in steps"
          :key="s.i"
          class="flex gap-3 rounded-md px-3 py-1.5 text-sm transition-colors"
          :class="s.i === current ? 'bg-primary-muted text-content' : 'hidden text-content-tertiary sm:flex'"
        >
          <span class="w-4 shrink-0 font-semibold" :class="s.i === current ? 'text-primary' : ''">
            {{ n + 1 }}
          </span>
          <span>{{ s.caption }}</span>
        </li>
      </ol>
      <div v-if="active === undefined" class="flex gap-2">
        <button class="btn-ghost border border-border-default px-3 py-1.5 text-sm" @click="tapped = !tapped">
          <Pause v-if="tapped" class="size-4" />
          <Play v-else class="size-4" />
          {{ tapped ? 'Пауза' : 'Играть' }}
        </button>
        <button
          class="btn border border-border-default px-3 py-1.5 text-sm"
          :class="slow ? 'bg-primary-muted text-primary' : 'hover:bg-surface-hover'"
          @click="slow = !slow"
        >
          <Snail class="size-4" /> Медленно
        </button>
      </div>
    </div>
  </div>
</template>
