<script setup lang="ts">
import { DRILL_GUARDS, DRILL_STRIKES } from '@/camera/drill'
import VoiceSettings from '@/components/VoiceSettings.vue'

/** Настройки тренировки: какие стойки и удары называть и сколько */
defineProps<{ pick: string[]; disabled: boolean }>()
const count = defineModel<number>('count', { required: true })
const emit = defineEmits<{ toggle: [id: string] }>()
</script>

<template>
  <section
    class="card flex flex-col gap-3 p-4"
    :class="disabled ? 'pointer-events-none opacity-60' : ''"
  >
    <div v-for="group in [{ title: 'Стойки', items: DRILL_GUARDS }, { title: 'Удары', items: DRILL_STRIKES }]" :key="group.title" class="flex flex-col gap-2">
      <h2 class="text-hint text-xs font-medium tracking-wider uppercase">{{ group.title }}</h2>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="d in group.items"
          :key="d.id"
          type="button"
          class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
          :class="pick.includes(d.id) ? 'border-primary bg-primary-muted text-primary' : 'border-border-default text-content-secondary hover:border-border-focus'"
          :aria-pressed="pick.includes(d.id)"
          @click="emit('toggle', d.id)"
        >
          {{ d.name }}
        </button>
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-2 text-sm">
      <span class="text-hint">Упражнений:</span>
      <button
        v-for="n in [5, 10, 20]"
        :key="n"
        type="button"
        class="cursor-pointer rounded-md border px-2.5 py-0.5 transition-colors"
        :class="count === n ? 'border-primary text-primary' : 'border-border-default hover:border-border-focus'"
        @click="count = n"
      >
        {{ n }}
      </button>
    </div>
    <VoiceSettings />
  </section>
</template>
