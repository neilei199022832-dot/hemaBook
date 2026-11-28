<script setup lang="ts">
import { computed } from 'vue'
import { useHemaStore } from '@/stores/hema'
import TermDetails from '@/components/TermDetails.vue'
import NotFoundView from '@/views/NotFoundView.vue'

const props = defineProps<{ id: string }>()

const store = useHemaStore()
const guard = computed(() => store.getGuard(props.id))

const relations = computed(() =>
  guard.value
    ? [
        { title: 'Из стойки выполняются', ids: guard.value.techniques },
        { title: 'Стойку ломает', ids: guard.value.brokenBy }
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
