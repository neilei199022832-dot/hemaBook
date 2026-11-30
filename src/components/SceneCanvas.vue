<script setup lang="ts">
import { computed } from 'vue'
import type { Paint, Scene } from '@/fencing/types'
import { SCALE, renderScene, sceneBounds, setCamera } from '@/fencing/render'

/** Отрисовка сцены в момент времени time — без логики проигрывания */
const props = withDefaults(
  defineProps<{
    scene: Scene
    time: number
    trail?: boolean
    chain?: boolean
    paths?: boolean
    /** Неподвижный кадр под эту дистанцию */
    span?: number
    /** Вид спереди на одного бойца (разбор зон) */
    front?: boolean
    /** Одиночного бойца нарисовать в цветах противника */
    blue?: boolean
  }>(),
  { trail: true, chain: false, paths: false, span: undefined, front: false, blue: false }
)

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
  bind: '#3b82f6',
  chain: '#34d399',
  strain: '#dc2626',
  trailHilt: '#7c3aed'
}

/** Вид спереди: кадр только вокруг фигуры */
const FRONT_BOUNDS = { x: -1.0 * SCALE, y: -2.2 * SCALE, width: 2.0 * SCALE, height: 2.38 * SCALE }

const bounds = computed(() => (props.front ? FRONT_BOUNDS : sceneBounds(props.scene, props.span)))
const result = computed(() => {
  const opts = { chain: props.chain, paths: props.paths }
  if (!props.front) return renderScene(props.scene, props.time, props.trail, opts)
  // Камера общая для всех сцен: на время отрисовки ставим её перед бойцом и сразу возвращаем
  setCamera(90, 5)
  try {
    return renderScene(props.scene, props.time, props.trail, opts)
  } finally {
    setCamera(20, 9)
  }
})
const paint = computed<Record<Paint, string>>(() =>
  props.blue ? { ...PAINT, meCloth: PAINT.oppCloth, meClothFar: PAINT.oppClothFar } : PAINT
)

defineExpose({ result })
</script>

<template>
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
        :style="{ stroke: paint.outline }"
        :stroke-width="d.width + 2 * d.outline"
        stroke-linecap="round"
      />
      <line
        :x1="d.pts[0][0]"
        :y1="d.pts[0][1]"
        :x2="d.pts[1][0]"
        :y2="d.pts[1][1]"
        :style="{ stroke: paint[d.paint] }"
        :stroke-width="d.width"
        stroke-linecap="round"
      />
    </g>
    <polygon
      v-else-if="d.kind === 'poly'"
      :points="d.pts.map((p) => p.join(',')).join(' ')"
      :style="{
        fill: paint[d.paint],
        stroke: d.stroke ? paint.outline : paint[d.paint],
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
          ? { fill: 'none', stroke: paint[d.paint], opacity: d.opacity }
          : {
              fill: paint[d.paint],
              stroke: d.stroke ? paint.outline : 'none',
              opacity: d.opacity
            }
      "
      :stroke-width="d.ring ? 4 : (d.stroke ?? 0)"
    />
    <polyline
      v-else-if="d.kind === 'polyline'"
      :points="d.pts.map((p) => p.join(',')).join(' ')"
      :style="{ fill: 'none', stroke: paint[d.paint], opacity: d.opacity }"
      :stroke-width="d.width"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
    <ellipse
      v-else
      :cx="d.c[0]"
      :cy="d.c[1]"
      :rx="d.rx"
      :ry="d.ry"
      :style="{ fill: paint[d.paint], opacity: d.opacity }"
    />
  </template>
  <slot />
</svg>
</template>
