<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/stores/settings'

/** Переключатель 3D: включено — иллюстрации на Three.js, выключено — лёгкие SVG */
const settings = useSettingsStore()
const { detailed } = storeToRefs(settings)
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="detailed"
    aria-label="3D-иллюстрации"
    class="tap flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-1 py-1 text-sm font-semibold transition-colors hover:bg-surface-hover sm:gap-1.5 sm:px-1.5"
    :class="detailed ? 'text-primary' : 'text-content-secondary'"
    :title="detailed ? '3D включено: объёмные иллюстрации, их можно вращать' : '3D выключено: лёгкие плоские иллюстрации'"
    @click="settings.toggleRenderMode()"
  >
    <span>3D</span>
    <span
      class="relative inline-flex h-5 w-8 shrink-0 items-center rounded-full transition-colors sm:w-9"
      :class="detailed ? 'bg-primary' : 'bg-surface-muted ring-1 ring-border-default ring-inset'"
    >
      <span
        class="absolute left-0.5 size-4 rounded-full bg-white shadow transition-transform"
        :class="detailed ? 'translate-x-3 sm:translate-x-4' : 'translate-x-0'"
      />
    </span>
  </button>
</template>
