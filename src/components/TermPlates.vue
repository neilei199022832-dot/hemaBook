<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronLeft, ChevronRight, ExternalLink, Image as ImageIcon, X, ZoomIn } from 'lucide-vue-next'
import { PLATES, PLATE_BOOKS, platePage, plateUrl } from '@/data/plates'

/** Гравюры и рисунки из трактатов к стойке или приёму. По нажатию картинка открывается крупно */
const props = defineProps<{ id: string }>()

const plates = computed(() => PLATES[props.id] ?? [])
/** Картинки кэшируются при первом показе: без сети новая не загрузится, и вместо неё остаётся подпись */
const failed = ref<string[]>([])

const dialog = ref<HTMLDialogElement>()
const opened = ref(false)
const index = ref(0)
const current = computed(() => plates.value[index.value])

function open(i: number) {
  index.value = i
  opened.value = true
  dialog.value?.showModal()
}
const step = (by: number) => (index.value = (index.value + by + plates.value.length) % plates.value.length)
</script>

<template>
  <section v-if="plates.length" class="card flex flex-col gap-3 p-4">
    <h3 class="text-hint flex items-center gap-2 text-xs font-medium uppercase tracking-wider">
      <ImageIcon class="size-4" /> В трактатах
    </h3>

    <div class="grid gap-5" :class="{ 'sm:grid-cols-2 lg:grid-cols-1': plates.length > 1 }">
      <figure
        v-for="(p, i) in plates"
        :key="p.file"
        class="flex flex-col gap-2"
        :class="{ 'sm:flex-row sm:gap-4 lg:flex-col lg:gap-2': plates.length === 1 }"
      >
        <button
          v-if="!failed.includes(p.file)"
          type="button"
          class="group relative w-full shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-border-default transition-colors hover:border-border-focus"
          :class="{ 'sm:w-1/2 lg:w-full': plates.length === 1 }"
          aria-label="Открыть картинку крупно"
          @click="open(i)"
        >
          <img
            :src="plateUrl(p)"
            :width="p.w"
            :height="p.h"
            :alt="p.caption"
            loading="lazy"
            decoding="async"
            class="h-auto w-full"
            @error="failed.push(p.file)"
          />
          <span class="absolute bottom-1.5 right-1.5 rounded bg-black/55 p-1 text-white opacity-70 transition-opacity group-hover:opacity-100">
            <ZoomIn class="size-4" />
          </span>
        </button>
        <figcaption class="flex flex-col gap-1 text-sm leading-snug">
          <span>{{ p.caption }}</span>
          <span v-if="p.note" class="text-content-secondary">{{ p.note }}</span>
          <span class="text-hint text-xs">{{ PLATE_BOOKS[p.book].title }}, {{ p.folio }}</span>
        </figcaption>
      </figure>
    </div>

    <Teleport to="body">
      <dialog
        ref="dialog"
        class="m-auto max-h-none max-w-none bg-transparent p-3 text-content backdrop:bg-black/75"
        aria-label="Картинка из трактата"
        @click.self="dialog?.close()"
        @close="opened = false"
        @keydown.left="step(-1)"
        @keydown.right="step(1)"
      >
        <figure v-if="opened && current" class="card flex w-fit max-w-[min(94vw,1040px)] flex-col gap-3 p-3 shadow-xl sm:p-4">
          <img
            :src="plateUrl(current)"
            :width="current.w"
            :height="current.h"
            :alt="current.caption"
            class="mx-auto h-auto max-h-[70vh] w-auto max-w-full rounded-md object-contain"
          />
          <figcaption class="flex flex-col gap-2 sm:flex-row sm:items-start sm:gap-3">
            <div class="flex min-w-0 flex-1 flex-col gap-1 text-sm leading-snug">
              <span>{{ current.caption }}</span>
              <span v-if="current.note" class="text-content-secondary">{{ current.note }}</span>
              <span class="text-hint text-xs">
                {{ PLATE_BOOKS[current.book].title }}, {{ current.folio }}. {{ PLATE_BOOKS[current.book].about }}
                <a :href="platePage(current)" target="_blank" rel="noopener" class="inline-flex items-center gap-1 text-primary hover:underline">
                  Вся страница на Wiktenauer <ExternalLink class="size-3" />
                </a>
              </span>
            </div>
            <div class="flex shrink-0 gap-1 self-end sm:self-auto">
              <template v-if="plates.length > 1">
                <button type="button" class="btn-ghost p-2" aria-label="Предыдущая картинка" @click="step(-1)">
                  <ChevronLeft class="size-5" />
                </button>
                <button type="button" class="btn-ghost p-2" aria-label="Следующая картинка" @click="step(1)">
                  <ChevronRight class="size-5" />
                </button>
              </template>
              <button type="button" class="btn-ghost p-2" aria-label="Закрыть" @click="dialog?.close()">
                <X class="size-5" />
              </button>
            </div>
          </figcaption>
        </figure>
      </dialog>
    </Teleport>
  </section>
</template>
