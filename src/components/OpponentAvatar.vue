<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { avatarUrl, type Opponent } from '@/simulator/opponents'

/** Портрет противника. Пока картинки нет (public/opponents/<id>.webp) — монограмма его цвета */
const props = withDefaults(defineProps<{ opponent: Opponent; size?: number }>(), { size: 64 })

const failed = ref(false)
watch(
  () => props.opponent.id,
  () => (failed.value = false)
)
const initials = computed(() =>
  props.opponent.name
    .split(' ')
    .filter((w) => w !== 'Мастер')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
)
</script>

<template>
  <span
    class="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-2 bg-surface-muted"
    :style="{ width: `${size}px`, height: `${size}px`, borderColor: opponent.color }"
  >
    <img
      v-if="!failed"
      :src="avatarUrl(opponent)"
      :alt="opponent.name"
      class="size-full object-cover"
      loading="lazy"
      @error="failed = true"
    />
    <span
      v-else
      class="flex size-full items-center justify-center font-serif font-semibold text-white"
      :style="{ background: `linear-gradient(145deg, ${opponent.color}, #1f1f1f)`, fontSize: `${size * 0.38}px` }"
      aria-hidden="true"
    >
      {{ initials }}
    </span>
  </span>
</template>
