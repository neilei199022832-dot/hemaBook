<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { AppLayoutsEnum } from '@/layouts/layouts.types'
import AppLayoutDefault from '@/layouts/AppLayoutDefault.vue'
import AppLayoutBlank from '@/layouts/AppLayoutBlank.vue'

const route = useRoute()

const component = computed(() =>
  route.meta.layout === AppLayoutsEnum.blank ? AppLayoutBlank : AppLayoutDefault
)
</script>

<template>
  <component :is="component">
    <slot />
  </component>
</template>
