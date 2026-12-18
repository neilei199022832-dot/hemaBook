<script setup lang="ts">
import { computed } from 'vue'
import { layoutScene } from '@/fencing/layout'
import { scenes } from '@/fencing/scenes'
import type { Scene } from '@/fencing/types'
import FencingScene from '@/components/FencingScene.vue'

/**
 * Миниатюра поверх видео: что сейчас нужно сделать. Стойку показываем без угрозы, которой
 * кончается её сцена: только как в неё встать. Удар — целиком. Противника убираем:
 * в маленькой картинке он вдвое уменьшает бойца
 */
const props = defineProps<{
  /** id термина: стойки или приёма */
  id: string
  kind: 'guard' | 'strike'
  name: string
  immersive: boolean
}>()

const scene = computed<Scene | undefined>(() => {
  const base = scenes[props.id]
  if (!base) return undefined
  const s = layoutScene(base)
  const end = props.kind === 'guard' ? (s.poster ?? s.frames.length - 1) : s.frames.length - 1
  const frames = s.frames.slice(0, end + 1).map((f) => ({ ...f, opp: undefined, bind: false }))
  if (props.kind === 'guard')
    frames[end] = { ...frames[end], hold: Math.max(frames[end].hold ?? 0, 1.6) }
  return { ...s, frames }
})
</script>

<template>
  <div
    v-if="scene"
    class="pointer-events-none flex w-[var(--thumb)] flex-col overflow-hidden rounded-xl bg-white/90 shadow-[0_12px_36px_-12px_rgb(0_0_0/0.8)] ring-1 ring-white/20 backdrop-blur-md dark:bg-slate-200/90"
  >
    <div class="aspect-square w-full">
      <FencingScene :key="id" class="h-full" :scene="scene" compact active />
    </div>
    <span
      class="truncate bg-slate-950/70 px-2 text-center font-medium text-white"
      :class="immersive ? 'py-1 text-base' : 'py-0.5 text-[11px]'"
    >
      {{ kind === 'guard' ? 'Стойка' : 'Удар' }} · {{ name }}
    </span>
  </div>
</template>
