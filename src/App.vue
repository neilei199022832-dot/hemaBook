<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import { feedback } from '@/composables/useFeedback'
import { clearNavDirection } from '@/composables/useSwipeNav'

const route = useRoute()

/** Прокручивается <main>, а не окно, поэтому scrollBehavior роутера сюда не дотягивается */
function resetScroll() {
  if (!route.hash) document.querySelector('main')?.scrollTo({ top: 0 })
}
/** Шелест страницы при переходе — только если звуки включены, и не при первой загрузке */
let first = true
function onEnter() {
  resetScroll()
  if (!first) feedback('page')
  first = false
}
</script>

<template>
  <AppLayout>
    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in" @before-enter="onEnter" @after-enter="clearNavDirection">
        <component :is="Component" :key="route.path" />
      </Transition>
    </RouterView>
  </AppLayout>
</template>
