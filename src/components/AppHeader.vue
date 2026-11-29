<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { ref } from 'vue'
import { Gamepad2, Hand, House, ListOrdered, Search, Shield, Swords } from 'lucide-vue-next'
import SearchPalette from '@/components/SearchPalette.vue'
import { RouteName } from '@/models/RouteName'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import RenderModeToggle from '@/components/RenderModeToggle.vue'
import TraditionFilter from '@/components/TraditionFilter.vue'

const links = [
  { to: { name: RouteName.GuardsPage }, label: 'Стойки', icon: Shield },
  { to: { name: RouteName.TechniquesPage }, label: 'Техника', icon: Swords },
  { to: { name: RouteName.CombosPage }, label: 'Связки', icon: ListOrdered },
  { to: { name: RouteName.GripsPage }, label: 'Хваты', icon: Hand },
  { to: { name: RouteName.SimulatorPage }, label: 'Эмулятор боя', short: 'Эмулятор', icon: Gamepad2 }
]

const searchOpen = ref(false)
</script>

<template>
  <header class="shrink-0 border-b border-border-default bg-surface-elevated/80 backdrop-blur">
    <div class="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
      <RouterLink
        :to="{ name: RouteName.HomePage }"
        class="flex shrink-0 items-center gap-2 font-semibold whitespace-nowrap"
      >
        <Swords class="size-5 text-primary" />
        <span>HEMA<span class="hidden sm:inline md:hidden lg:inline"> · длинный меч</span></span>
      </RouterLink>

      <!-- На широких экранах навигация в шапке, на телефоне — внизу -->
      <nav class="hidden items-center gap-1 md:flex">
        <RouterLink
          v-for="link in links"
          :key="link.label"
          :to="link.to"
          class="rounded-md px-2 py-1.5 text-sm whitespace-nowrap lg:px-3 text-content-secondary transition-colors hover:bg-surface-hover hover:text-content"
          active-class="!text-primary bg-primary-muted"
        >
          <span class="lg:hidden">{{ link.short ?? link.label }}</span>
          <span class="hidden lg:inline">{{ link.label }}</span>
        </RouterLink>
      </nav>

      <div class="ml-auto flex items-center gap-1 sm:gap-2">
        <button
          class="btn-ghost flex items-center gap-2 rounded-md border border-border-default px-2 py-1.5 text-sm text-content-tertiary hover:text-content"
          title="Поиск (Ctrl+K или /)"
          aria-label="Поиск"
          @click="searchOpen = true"
        >
          <Search class="size-4" />
          <kbd class="hidden rounded bg-surface-muted px-1.5 text-[11px] xl:inline">Ctrl K</kbd>
        </button>
        <TraditionFilter />
        <RenderModeToggle />
        <ThemeSwitcher />
      </div>
    </div>
  </header>

  <!-- Нижняя панель навигации на телефоне -->
  <nav
    class="fixed inset-x-0 bottom-0 z-40 border-t border-border-default bg-surface-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
  >
    <div class="grid grid-cols-6">
      <RouterLink
        :to="{ name: RouteName.HomePage }"
        class="flex flex-col items-center gap-0.5 py-2 text-[11px] text-content-tertiary"
        exact-active-class="!text-primary"
      >
        <House class="size-5" /> Главная
      </RouterLink>
      <RouterLink
        v-for="link in links"
        :key="link.label"
        :to="link.to"
        class="flex flex-col items-center gap-0.5 py-2 text-[11px] text-content-tertiary"
        active-class="!text-primary"
      >
        <component :is="link.icon" class="size-5" /> {{ link.short ?? link.label }}
      </RouterLink>
    </div>
  </nav>
  <SearchPalette v-model:open="searchOpen" />
</template>
