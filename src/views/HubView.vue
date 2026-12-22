<script setup lang="ts">
import { computed } from 'vue'
import SectionLinks from '@/components/SectionLinks.vue'
import { GROUPS, type SectionGroup } from '@/data/sections'

/** Страница группы разделов: «Учебник», «Тренировка», «Бой» */
const props = defineProps<{ group: SectionGroup['id'] }>()
const g = computed(() => GROUPS.find((x) => x.id === props.group)!)
</script>

<template>
  <div class="flex flex-col gap-5">
    <header class="flex flex-col gap-1">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">{{ g.label }}</h1>
      <p class="plain text-muted">{{ g.text }}</p>
    </header>
    <SectionLinks :sections="g.sections" />
  </div>
</template>
