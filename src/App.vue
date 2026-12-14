<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'

const route = useRoute()

/** Прокручивается <main>, а не окно, поэтому scrollBehavior роутера сюда не дотягивается */
function resetScroll() {
  if (!route.hash) document.querySelector('main')?.scrollTo({ top: 0 })
}
</script>

<template>
  <AppLayout>
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in" @before-enter="resetScroll">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </AppLayout>
</template>
