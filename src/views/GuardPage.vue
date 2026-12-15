<script setup lang="ts">
import { computed } from 'vue'
import { useHemaStore } from '@/stores/hema'
import TermDetails from '@/components/TermDetails.vue'
import NotFoundView from '@/views/NotFoundView.vue'

const props = defineProps<{ id: string }>()

const store = useHemaStore()
const guard = computed(() => store.getGuard(props.id))

const relations = computed((): { title: string; ids: string[]; query?: Record<string, string>; note?: string }[] =>
  guard.value
    ? [
        // Ссылки сразу открывают иллюстрацию из этой стойки / против этой стойки
        { title: 'Из стойки выполняются', ids: guard.value.techniques, query: { start: guard.value.id } },
        {
          title: 'Стойку ломает',
          ids: guard.value.brokenBy,
          query: { opp: guard.value.id },
          note: guard.value.brokenBy.length ? undefined : guard.value.brokenNote
        }
      ]
    : []
)
</script>

<template>
  <TermDetails
    v-if="guard"
    :term="guard"
    :label="guard.primary ? 'Основная стойка' : 'Стойка'"
    :relations="relations"
  />
  <NotFoundView v-else />
</template>
