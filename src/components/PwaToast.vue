<script setup lang="ts">
import { ref, watch } from 'vue'
import { useOnline } from '@vueuse/core'
import { CloudOff, Download, RefreshCw, X } from 'lucide-vue-next'
import { applyUpdate, needRefresh, offlineReady } from '@/pwa/register'

/** Уведомления офлайн-режима: учебник сохранён, есть новая версия, нет сети */
const online = useOnline()
const later = ref(false)

watch(offlineReady, (ready) => {
  if (ready) setTimeout(() => (offlineReady.value = false), 7000)
})
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-3 md:bottom-4"
    aria-live="polite"
  >
    <div
      v-if="needRefresh && !later"
      class="card pointer-events-auto flex w-full max-w-md items-center gap-3 p-3 text-sm shadow-lg"
    >
      <RefreshCw class="size-5 shrink-0 text-primary" />
      <span class="min-w-0 flex-1">Вышла новая версия учебника.</span>
      <button class="btn-primary shrink-0 px-3 py-1.5 text-sm" @click="applyUpdate">Обновить</button>
      <button class="btn-ghost shrink-0 p-1.5" aria-label="Позже" @click="later = true"><X class="size-4" /></button>
    </div>
    <div
      v-else-if="offlineReady"
      class="card pointer-events-auto flex w-full max-w-md items-center gap-3 p-3 text-sm shadow-lg"
    >
      <Download class="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      <span class="min-w-0 flex-1">Учебник сохранён на устройстве и теперь работает без интернета.</span>
      <button class="btn-ghost shrink-0 p-1.5" aria-label="Закрыть" @click="offlineReady = false">
        <X class="size-4" />
      </button>
    </div>
    <div
      v-if="!online"
      class="pointer-events-auto flex items-center gap-1.5 rounded-full border border-border-default bg-surface-elevated px-3 py-1 text-xs text-content-secondary shadow"
    >
      <CloudOff class="size-3.5" /> Нет сети — открыта сохранённая копия. Ссылки на трактаты не откроются.
    </div>
  </div>
</template>
