<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, Smartphone, Share } from 'lucide-vue-next'
import { canInstall, isIos, isStandalone, promptInstall } from '@/pwa/register'

/** Карточка «Установить на телефон» на главной */
const installed = isStandalone()
const ios = isIos()
const prod = import.meta.env.PROD
const mode = computed(() => (installed ? 'installed' : canInstall.value ? 'prompt' : ios ? 'ios' : 'manual'))
</script>

<template>
  <section class="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:gap-5">
    <Smartphone class="size-8 shrink-0 text-primary" />
    <div class="flex min-w-0 flex-1 flex-col gap-1">
      <h2 class="text-lg font-semibold">Учебник в зале — без интернета</h2>
      <p v-if="mode === 'installed'" class="text-muted flex items-center gap-1.5 text-sm">
        <CheckCircle2 class="size-4 text-emerald-600 dark:text-emerald-400" /> Установлен. Все разделы, анимации и
        тренажёр работают офлайн.
      </p>
      <p v-else-if="mode === 'ios'" class="text-muted text-sm">
        В Safari нажмите <Share class="inline size-4 align-text-bottom" /> «Поделиться», затем «На экран „Домой“». После
        первого открытия учебник работает без сети.
      </p>
      <p v-else-if="mode === 'prompt'" class="text-muted text-sm">
        Установите учебник как приложение: иконка на главном экране, полноэкранный режим, работа без сети.
      </p>
      <p v-else class="text-muted text-sm">
        Откройте учебник один раз с интернетом — он сохранится в браузере и дальше откроется без сети. В меню
        браузера выберите «Установить приложение» или «Добавить на главный экран».
      </p>
      <p v-if="!prod" class="text-hint text-xs">Офлайн-режим включается только в собранной версии (GitHub Pages, vite preview).</p>
    </div>
    <button v-if="mode === 'prompt'" class="btn-primary shrink-0" @click="promptInstall">Установить</button>
  </section>
</template>
