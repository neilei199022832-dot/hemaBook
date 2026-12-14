<script setup lang="ts">
import { Moon, Sun, Palette as PaletteIcon } from 'lucide-vue-next'
import {
  isDark,
  paletteOptions,
  setContentPalette,
  setSurfacePalette,
  setThemeStyle,
  styleOptions,
  toggleDarkMode,
  useContentPalette,
  useSurfacePalette,
  useThemeStyle
} from '@/composables/useTheme'
import Popover from '@/components/baseComponents/Popover.vue'

const contentPalette = useContentPalette()
const surfacePalette = useSurfacePalette()
const themeStyle = useThemeStyle()
</script>

<template>
  <div class="flex shrink-0 items-center sm:gap-1 ">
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
        <button class="btn-ghost rounded-full p-1.5 sm:p-2 " title="Палитра" aria-label="Палитра">
          <PaletteIcon class="size-5" />
        </button>
      </template>

      <div class="flex w-60 flex-col gap-3 ">
        <div>
          <div class="text-hint px-1 pb-1 text-xs">Стиль</div>
          <div class="grid grid-cols-2 gap-1.5">
            <button
              v-for="o in styleOptions"
              :key="o.value"
              class="theme-style-tile flex cursor-pointer flex-col overflow-hidden rounded-md border-2 text-left transition hover:-translate-y-0.5"
              :class="themeStyle === o.value ? 'border-primary' : 'border-border-default'"
              :title="o.hint"
              @click="setThemeStyle(o.value)"
            >
              <span class="h-9 w-full" :class="`theme-style-preview-${o.value}`" />
              <span class="px-1.5 py-1 text-xs font-medium">{{ o.label }}</span>
            </button>
          </div>
        </div>
        <div
          v-for="layer in ['content', 'surface'] as const"
          :key="layer"
          :class="themeStyle === 'kcd' ? 'opacity-50' : ''"
          :title="themeStyle === 'kcd' ? 'Выбор палитры вернёт классический стиль' : undefined"
        >
          <div class="text-hint px-1 pb-1 text-xs">{{ layer === 'content' ? 'Текст' : 'Фон' }}</div>
          <div class="flex flex-wrap gap-1.5 px-1">
            <button
              v-for="p in paletteOptions"
              :key="p.value"
              class="size-6 cursor-pointer rounded-full border-2 transition-transform hover:scale-110"
              :class="
                themeStyle === 'classic' &&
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
