<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { isGuard } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'

const props = defineProps<{ id: string; query?: Record<string, string> }>()

const store = useHemaStore()
const term = computed(() => store.getTerm(props.id))
</script>

<template>
  <RouterLink
    v-if="term"
    :to="{
      name: isGuard(term) ? RouteName.GuardPage : RouteName.TechniquePage,
      params: { id: term.id },
      query
    }"
    class="tap inline-flex items-center gap-1.5 rounded-full border border-border-default bg-surface px-3 py-1 text-sm transition-colors hover:border-border-focus hover:text-primary"
    :title="term.summary"
  >
    <span class="font-medium">{{ term.name.original }}</span>
    <span class="text-hint">· {{ term.name.ru }}</span>
  </RouterLink>
  <span v-else class="text-hint text-sm">{{ id }}</span>
</template>
