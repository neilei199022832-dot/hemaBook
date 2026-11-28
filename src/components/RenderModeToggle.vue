<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { Box, Zap } from 'lucide-vue-next'
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
const { detailed } = storeToRefs(settings)
</script>

<template>
  <button
    class="btn-ghost gap-1.5 rounded-full px-2 py-1.5 text-sm sm:px-3"
    :class="detailed ? 'text-primary' : 'text-content-secondary'"
    :title="
      detailed
        ? 'Детально: 3D-иллюстрации (Three.js). Нажмите для быстрого режима'
        : 'Быстро: лёгкие SVG-иллюстрации. Нажмите для детального 3D'
    "
    :aria-label="detailed ? 'Режим: детально (3D)' : 'Режим: быстро'"
    @click="settings.toggleRenderMode()"
  >
    <Box v-if="detailed" class="size-5" />
    <Zap v-else class="size-5" />
    <span class="hidden lg:inline">{{ detailed ? 'Детально' : 'Быстро' }}</span>
  </button>
</template>
