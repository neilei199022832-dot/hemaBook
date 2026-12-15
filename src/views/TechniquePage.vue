<script setup lang="ts">
import { computed } from 'vue'
import { useHemaStore } from '@/stores/hema'
import { kindLabels } from '@/utils/labels'
import TermDetails from '@/components/TermDetails.vue'
import NotFoundView from '@/views/NotFoundView.vue'

const props = defineProps<{ id: string }>()

const store = useHemaStore()
const technique = computed(() => store.getTechnique(props.id))

const relations = computed(() => {
  const t = technique.value
  if (!t) return []
  return [
    // Связь бывает записана только у стойки — показываем с обеих сторон
    { title: 'Из стоек', ids: [...new Set([...t.fromGuards, ...store.allGuards.filter((g) => g.techniques.includes(t.id)).map((g) => g.id)])] },
    { title: 'Приходит в', ids: t.toGuards ?? [] },
    { title: 'Работает против', ids: t.counters },
    { title: 'Против него работает', ids: store.getCounteredBy(t.id).map((x) => x.id) },
    { title: 'Связано', ids: t.related ?? [] }
  ]
})
</script>

<template>
  <TermDetails
    v-if="technique"
    :term="technique"
    :label="kindLabels[technique.kind]"
    :relations="relations"
  />
  <NotFoundView v-else />
</template>
