<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useMediaQuery } from '@vueuse/core'
import { Pause, Play, Snail } from 'lucide-vue-next'
import type { Paint, Scene } from '@/fencing/types'
import { renderScene, sceneBounds } from '@/fencing/render'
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
  }>(),
  { active: undefined, compact: false, once: false }
)

const emit = defineEmits<{ finished: [] }>()

/** Цвета фигур фиксированные (геральдика), служебные — из темы */
const PAINT: Record<Paint, string> = {
  meCloth: '#b91c1c',
  meClothFar: '#7f1d1d',
  oppCloth: '#3b5b8a',
  oppClothFar: '#263b5c',
  steel: '#cdd3da',
  steelFar: '#8c96a1',
  steelDark: '#3f4650',
  blade: '#eef1f4',
  fuller: '#9aa3ad',
  hilt: '#5d6470',
  grip: '#4a2e17',
  outline: '#1c2128',
  shadow: 'color-mix(in srgb, var(--content) 10%, transparent)',
  ground: 'var(--border)',
  trail: '#ef4444',
  trailOpp: 'var(--content-tertiary)',
  hit: '#f59e0b',
  bind: '#3b82f6'
}

/** Сенсорный экран без наведения */
const touch = useMediaQuery('(hover: none)')
const hovered = ref(false)
const tapped = ref(false)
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

const bounds = computed(() => sceneBounds(props.scene))
const result = computed(() => renderScene(props.scene, time.value, playing.value))
const steps = computed(() =>
  props.scene.frames.map((f, i) => ({ i, caption: f.caption })).filter((s) => s.caption)
)
const current = computed(() => (playing.value ? result.value.frame : (props.scene.poster ?? 0)))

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
      <svg
        :viewBox="`${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`"
        class="block h-full w-full"
        preserveAspectRatio="xMidYMid meet"
        role="img"
      >
        <template v-for="(d, i) in result.drawables" :key="i">
          <g v-if="d.kind === 'line'" :style="{ opacity: d.opacity }">
            <line
              v-if="d.outline"
              :x1="d.pts[0][0]"
              :y1="d.pts[0][1]"
              :x2="d.pts[1][0]"
              :y2="d.pts[1][1]"
              :style="{ stroke: PAINT.outline }"
              :stroke-width="d.width + 2 * d.outline"
              stroke-linecap="round"
            />
            <line
              :x1="d.pts[0][0]"
              :y1="d.pts[0][1]"
              :x2="d.pts[1][0]"
              :y2="d.pts[1][1]"
              :style="{ stroke: PAINT[d.paint] }"
              :stroke-width="d.width"
              stroke-linecap="round"
            />
          </g>
          <polygon
            v-else-if="d.kind === 'poly'"
            :points="d.pts.map((p) => p.join(',')).join(' ')"
            :style="{
              fill: PAINT[d.paint],
              stroke: d.stroke ? PAINT.outline : PAINT[d.paint],
              opacity: d.opacity
            }"
            :stroke-width="d.stroke ?? 6"
            stroke-linejoin="round"
          />
          <circle
            v-else-if="d.kind === 'circle'"
            :cx="d.c[0]"
            :cy="d.c[1]"
            :r="d.r"
            :style="
              d.ring
                ? { fill: 'none', stroke: PAINT[d.paint], opacity: d.opacity }
                : {
                    fill: PAINT[d.paint],
                    stroke: d.stroke ? PAINT.outline : 'none',
                    opacity: d.opacity
                  }
            "
            :stroke-width="d.ring ? 4 : (d.stroke ?? 0)"
          />
          <ellipse
            v-else
            :cx="d.c[0]"
            :cy="d.c[1]"
            :rx="d.rx"
            :ry="d.ry"
            :style="{ fill: PAINT[d.paint], opacity: d.opacity }"
          />
        </template>
      </svg>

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
