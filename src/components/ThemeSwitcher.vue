<script setup lang="ts">
import { Moon, Sun, Palette as PaletteIcon } from 'lucide-vue-next'
import {
  isDark,
  paletteOptions,
  setContentPalette,
  setSurfacePalette,
  toggleDarkMode,
  useContentPalette,
  useSurfacePalette
} from '@/composables/useTheme'
import Popover from '@/components/baseComponents/Popover.vue'

const contentPalette = useContentPalette()
const surfacePalette = useSurfacePalette()
</script>

<template>
  <div class="flex shrink-0 items-center sm:gap-1">
    <button
      class="btn-ghost rounded-full p-1.5 sm:p-2"
      :title="isDark ? 'Светлая тема' : 'Тёмная тема'"
      aria-label="Переключить тему"
      @click="toggleDarkMode"
    >
      <Sun v-if="isDark" class="size-5 text-primary" />
      <Moon v-else class="size-5 text-primary" />
    </button>

    <Popover>
      <template #trigger>
        <button class="btn-ghost rounded-full p-1.5 sm:p-2" title="Палитра" aria-label="Палитра">
          <PaletteIcon class="size-5" />
        </button>
      </template>

      <div class="flex w-56 flex-col gap-3">
        <div v-for="layer in (['content', 'surface'] as const)" :key="layer">
          <div class="text-hint px-1 pb-1 text-xs">{{ layer === 'content' ? 'Текст' : 'Фон' }}</div>
          <div class="flex flex-wrap gap-1.5 px-1">
            <button
              v-for="p in paletteOptions"
              :key="p.value"
              class="size-6 cursor-pointer rounded-full border-2 transition-transform hover:scale-110"
              :class="
                (layer === 'content' ? contentPalette : surfacePalette) === p.value
                  ? 'border-primary'
                  : 'border-transparent'
              "
              :style="{ backgroundColor: p.color }"
              :title="p.label"
              @click="layer === 'content' ? setContentPalette(p.value) : setSurfacePalette(p.value)"
            />
          </div>
        </div>
      </div>
    </Popover>
  </div>
</template>
