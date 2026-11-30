<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { onClickOutside } from '@vueuse/core'
import {
  ArrowLeftRight,
  Camera,
  ChevronDown,
  Columns2,
  Compass,
  Crosshair,
  Ellipsis,
  Gamepad2,
  GraduationCap,
  Hand,
  House,
  ListOrdered,
  Search,
  Shield,
  Swords,
  Timer
} from 'lucide-vue-next'
import SearchPalette from '@/components/SearchPalette.vue'
import { RouteName } from '@/models/RouteName'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import RenderModeToggle from '@/components/RenderModeToggle.vue'
import TraditionFilter from '@/components/TraditionFilter.vue'

/** Основные разделы — всегда на виду */
const links = [
  { to: { name: RouteName.GuardsPage }, label: 'Стойки', icon: Shield },
  { to: { name: RouteName.TechniquesPage }, label: 'Техника', icon: Swords },
  { to: { name: RouteName.CombosPage }, label: 'Связки', icon: ListOrdered },
  { to: { name: RouteName.StrategyPage }, label: 'Стратегия', icon: Compass }
]
/** Эмулятор на широком экране тоже в шапке, на узком — в «Ещё» */
const simulator = { to: { name: RouteName.SimulatorPage }, label: 'Эмулятор боя', icon: Gamepad2 }
/** Остальные разделы — в меню «Ещё» */
const more = [
  simulator,
  { to: { name: RouteName.TrainerPage }, label: 'Тренажёр реакции', icon: Timer },
  { to: { name: RouteName.CameraPage }, label: 'Проверка по камере', icon: Camera },
  { to: { name: RouteName.DistancePage }, label: 'Фазы и дистанция', icon: ArrowLeftRight },
  { to: { name: RouteName.OpeningsPage }, label: 'Четыре зоны', icon: Crosshair },
  { to: { name: RouteName.GripsPage }, label: 'Хваты', icon: Hand },
  { to: { name: RouteName.QuizPage }, label: 'Самопроверка', icon: GraduationCap },
  { to: { name: RouteName.ComparePage }, label: 'Сравнение школ', icon: Columns2 }
]

const route = useRoute()
const moreOpen = ref(false)
const moreBox = ref<HTMLElement>()
const moreBoxMobile = ref<HTMLElement>()
onClickOutside(moreBox, () => (moreOpen.value = false), { ignore: [moreBoxMobile] })
watch(
  () => route.fullPath,
  () => (moreOpen.value = false)
)
const moreActive = computed(() => more.some((m) => m.to.name === route.name))
const moreActiveWide = computed(() => more.slice(1).some((m) => m.to.name === route.name))

const searchOpen = ref(false)
</script>

<template>
  <header class="shrink-0 border-b border-border-default bg-surface-elevated/80 backdrop-blur">
    <div class="mx-auto flex h-14 w-full max-w-6xl min-w-0 items-center gap-2 px-3 sm:gap-6 sm:px-6">
      <RouterLink
        :to="{ name: RouteName.HomePage }"
        class="flex shrink-0 items-center gap-2 font-semibold whitespace-nowrap"
      >
        <Swords class="size-5 text-primary" />
        <span class="hidden min-[400px]:inline">HEMA<span class="hidden sm:inline md:hidden lg:inline"> · длинный меч</span></span>
      </RouterLink>

      <!-- На широких экранах навигация в шапке, на телефоне — внизу -->
      <nav class="hidden items-center gap-1 md:flex">
        <RouterLink
          v-for="link in links"
          :key="link.label"
          :to="link.to"
          class="rounded-md px-2 py-1.5 text-sm whitespace-nowrap text-content-secondary transition-colors hover:bg-surface-hover hover:text-content lg:px-3"
          active-class="!text-primary bg-primary-muted"
        >
          {{ link.label }}
        </RouterLink>
        <RouterLink
          :to="simulator.to"
          class="hidden rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-content-secondary transition-colors hover:bg-surface-hover hover:text-content lg:inline-flex"
          active-class="!text-primary bg-primary-muted"
        >
          Эмулятор
        </RouterLink>
        <div ref="moreBox" class="relative">
          <button
            class="flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-sm whitespace-nowrap transition-colors hover:bg-surface-hover hover:text-content lg:px-3"
            :class="
              moreActiveWide
                ? 'bg-primary-muted text-primary'
                : moreActive
                  ? 'text-content-secondary max-lg:bg-primary-muted max-lg:text-primary'
                  : 'text-content-secondary'
            "
            :aria-expanded="moreOpen"
            aria-haspopup="menu"
            @click="moreOpen = !moreOpen"
          >
            Ещё <ChevronDown class="size-3.5 transition-transform" :class="moreOpen ? 'rotate-180' : ''" />
          </button>
          <div
            v-if="moreOpen"
            role="menu"
            class="absolute top-full left-0 z-50 mt-1 flex w-56 flex-col rounded-lg border border-border-default bg-surface-elevated p-1 shadow-lg"
          >
            <RouterLink
              v-for="(m, i) in more"
              :key="m.label"
              :to="m.to"
              role="menuitem"
              class="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-surface-hover"
              :class="i === 0 ? 'lg:hidden' : ''"
              active-class="!text-primary bg-primary-muted"
            >
              <component :is="m.icon" class="size-4 text-primary" /> {{ m.label }}
            </RouterLink>
          </div>
        </div>
      </nav>

      <div class="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
        <button
          class="btn-ghost flex shrink-0 items-center gap-2 rounded-md border border-border-default px-1.5 py-1.5 text-sm text-content-tertiary hover:text-content sm:px-2"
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
    <div ref="moreBoxMobile" class="relative grid grid-cols-6">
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
        <component :is="link.icon" class="size-5" /> {{ link.label }}
      </RouterLink>
      <button
        class="flex cursor-pointer flex-col items-center gap-0.5 py-2 text-[11px]"
        :class="moreActive || moreOpen ? 'text-primary' : 'text-content-tertiary'"
        :aria-expanded="moreOpen"
        @click="moreOpen = !moreOpen"
      >
        <Ellipsis class="size-5" /> Ещё
      </button>
      <div
        v-if="moreOpen"
        role="menu"
        class="absolute right-2 bottom-full mb-2 flex w-56 flex-col rounded-lg border border-border-default bg-surface-elevated p-1 shadow-lg"
      >
        <RouterLink
          v-for="m in more"
          :key="m.label"
          :to="m.to"
          role="menuitem"
          class="flex items-center gap-2 rounded-md px-3 py-2.5 text-sm hover:bg-surface-hover"
          active-class="!text-primary bg-primary-muted"
        >
          <component :is="m.icon" class="size-4 text-primary" /> {{ m.label }}
        </RouterLink>
      </div>
    </div>
  </nav>
  <SearchPalette v-model:open="searchOpen" />
</template>
