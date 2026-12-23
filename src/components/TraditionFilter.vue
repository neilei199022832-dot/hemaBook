<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useHemaStore } from '@/stores/hema'
import { traditionLabels } from '@/utils/labels'
import type { Tradition } from '@/models/hema'

const { tradition } = storeToRefs(useHemaStore())

const options: { value: Tradition | null; label: string }[] = [
  { value: null, label: 'Все' },
  ...(Object.keys(traditionLabels) as Tradition[]).map((value) => ({
    value,
    label: traditionLabels[value]
  }))
]
</script>

<template>
  <select
    v-model="tradition"
    class="input-base max-w-[6.5rem] min-w-0 px-2 md:min-w-[6.5rem] py-1 text-sm sm:max-w-[8.5rem]"
    aria-label="Традиция"
    title="Традиция"
  >
    <option v-for="o in options" :key="o.label" :value="o.value">{{ o.label }}</option>
  </select>
</template>
