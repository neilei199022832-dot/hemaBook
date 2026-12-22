<script setup lang="ts">
import { Moon, Sun, Palette as PaletteIcon, PlayCircle, Vibrate, Volume2 } from 'lucide-vue-next'
import { sceneAutoplay } from '@/stores/settings'
import { canVibrate, feedback, soundOn, vibrationOn } from '@/composables/useFeedback'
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
        <button class="btn-ghost rounded-full p-1.5 sm:p-2 " title="Оформление и звук" aria-label="Оформление и звук">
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
              class="size-6 tap cursor-pointer rounded-full border-2 transition-transform hover:scale-110"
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
        <div class="flex flex-col gap-1 border-t border-border-default pt-2">
          <div class="text-hint px-1 text-xs">Анимация и отклик</div>
          <label class="flex cursor-pointer items-center justify-between gap-2 rounded-md px-1 py-1 text-sm hover:bg-surface-hover">
            <span class="flex items-center gap-2"><PlayCircle class="size-4 text-primary" /> Автопроигрывание</span>
            <input v-model="sceneAutoplay" type="checkbox" class="size-4 cursor-pointer accent-[var(--color-primary)]" />
          </label>
          <label class="flex cursor-pointer items-center justify-between gap-2 rounded-md px-1 py-1 text-sm hover:bg-surface-hover">
            <span class="flex items-center gap-2"><Volume2 class="size-4 text-primary" /> Звуки</span>
            <input v-model="soundOn" type="checkbox" class="size-4 cursor-pointer accent-[var(--color-primary)]" @change="soundOn && feedback('command')" />
          </label>
          <label
            v-if="canVibrate"
            class="flex cursor-pointer items-center justify-between gap-2 rounded-md px-1 py-1 text-sm hover:bg-surface-hover"
          >
            <span class="flex items-center gap-2"><Vibrate class="size-4 text-primary" /> Вибрация</span>
            <input v-model="vibrationOn" type="checkbox" class="size-4 cursor-pointer accent-[var(--color-primary)]" @change="vibrationOn && feedback('right', { sound: false })" />
          </label>
        </div>
      </div>
    </Popover>
  </div>
</template>
