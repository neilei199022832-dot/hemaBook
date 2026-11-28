<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { RouteName } from '@/models/RouteName'
</script>

<template>
  <div class="flex flex-col items-center gap-4 py-24 text-center">
    <div class="font-serif text-6xl font-semibold text-primary">404</div>
    <p class="text-muted">Такой страницы в учебнике нет.</p>
    <RouterLink :to="{ name: RouteName.HomePage }" class="btn-primary">На главную</RouterLink>
  </div>
</template>
