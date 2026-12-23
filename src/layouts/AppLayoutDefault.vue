<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import PwaToast from '@/components/PwaToast.vue'
</script>

<template>
  <div class="flex h-full flex-col overflow-x-clip">
    <AppHeader />
    <!-- По горизонтали скрыто: страница при появлении сдвинута вбок и на миг давала прокрутку -->
    <main class="custom-scrollbar min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
      <div class="book-page mx-auto w-full max-w-6xl px-4 pt-6 pb-24 sm:px-6 sm:pt-8 md:pb-10">
        <slot />
      </div>
    </main>
    <PwaToast />
  </div>
</template>
