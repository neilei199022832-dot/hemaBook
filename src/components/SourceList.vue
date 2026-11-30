<script setup lang="ts">
import { BookOpen, ExternalLink } from 'lucide-vue-next'
import type { SourceRef } from '@/models/hema'

/** Блок «На чём основано» для разделов-обзоров */
defineProps<{ sources: SourceRef[]; note?: string; title?: string }>()
</script>

<template>
  <section class="card flex flex-col gap-2 p-4">
    <h3 class="text-hint flex items-center gap-1.5 text-xs font-medium tracking-wider uppercase">
      <BookOpen class="size-4" /> {{ title ?? 'На чём основано' }}
    </h3>
    <ul class="space-y-1 text-sm text-content-secondary">
      <li v-for="s in sources" :key="s.treatise + (s.folio ?? '')">
        <a
          v-if="s.url"
          :href="s.url"
          target="_blank"
          rel="noopener"
          class="inline-flex items-start gap-1.5 underline decoration-border-default underline-offset-2 hover:text-primary"
        >
          {{ s.treatise }}<ExternalLink class="mt-0.5 size-3.5 shrink-0" />
        </a>
        <span v-else>{{ s.treatise }}</span>
        <span v-if="s.folio" class="text-hint">, {{ s.folio }}</span>
      </li>
    </ul>
    <p v-if="note" class="text-hint text-xs">{{ note }}</p>
  </section>
</template>
