<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { onClickOutside } from '@vueuse/core'
import { ChevronDown, Ellipsis, House, Search, Swords } from 'lucide-vue-next'
import SearchPalette from '@/components/SearchPalette.vue'
import { RouteName } from '@/models/RouteName'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import { ALL_SECTIONS, GROUPS, groupOf, sectionOf, type Section } from '@/data/sections'
import { useNavIndicator } from '@/composables/useNavIndicator'
import RenderModeToggle from '@/components/RenderModeToggle.vue'
import TraditionFilter from '@/components/TraditionFilter.vue'

const section = (name: RouteName) => ALL_SECTIONS.find((s) => s.name === name)!
/** Основные разделы — на широком экране всегда на виду, остальные — в меню «Ещё» по группам */
const links = [RouteName.GuardsPage, RouteName.TechniquesPage, RouteName.CombosPage, RouteName.StrategyPage].map(section)
/** «Ещё» на телефоне: то, что нужно часто, но не сражаться и не читать. Всё прочее — на страницах групп */
const quick = [
  RouteName.PathPage,
  RouteName.LessonPage,
  RouteName.MasteryPage,
  RouteName.JournalPage,
  RouteName.TournamentPage,
  RouteName.StrategyPage,
  RouteName.ComparePage
].map(section)

const route = useRoute()
const moreOpen = ref(false)
const moreBox = ref<HTMLElement>()
const moreBoxMobile = ref<HTMLElement>()
onClickOutside(moreBox, () => (moreOpen.value = false), { ignore: [moreBoxMobile] })
watch(
  () => route.fullPath,
  () => (moreOpen.value = false)
)
const isActive = (s: Section) => s.name === route.name || !!s.inner?.includes(route.name as RouteName)
/** Открытый раздел не вынесен в шапку — подсвечиваем «Ещё» */
const moreActive = computed(() => {
  const s = sectionOf(route.name)
  return !!s && !links.includes(s)
})
const group = computed(() => groupOf(route.name))

const searchOpen = ref(false)

// Плашка активного раздела переезжает между пунктами
const deskNav = ref<HTMLElement>()
const desk = useNavIndicator(deskNav)
const mobile = useNavIndicator(moreBoxMobile)
</script>

<template>
  <header class="app-header relative z-30 shrink-0 border-b border-border-default bg-surface-elevated/80 backdrop-blur">
    <div class="mx-auto flex h-14 w-full max-w-6xl min-w-0 items-center gap-2 px-3 sm:gap-6 sm:px-6 md:gap-2 lg:gap-6">
      <RouterLink
        :to="{ name: RouteName.HomePage }"
        class="flex shrink-0 items-center gap-2 font-semibold whitespace-nowrap"
      >
        <Swords class="size-5 text-primary" />
        <span class="hidden min-[400px]:inline">HEMA<span class="hidden sm:inline md:hidden lg:inline"> · длинный меч</span></span>
      </RouterLink>

      <!-- На широких экранах навигация в шапке, на телефоне — внизу -->
      <nav ref="deskNav" class="relative hidden items-center gap-1 md:flex">
        <span
          class="nav-indicator absolute inset-y-0 my-auto h-8 rounded-md bg-primary-muted"
          :class="desk.animate.value ? 'transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]' : ''"
          :style="{ left: `${desk.box.value.left}px`, width: `${desk.box.value.width}px`, opacity: desk.box.value.visible ? 1 : 0 }"
        />
        <RouterLink
          v-for="link in links"
          :key="link.name"
          :to="{ name: link.name }"
          class="relative rounded-md px-2 py-1.5 text-sm whitespace-nowrap transition-colors lg:px-3"
          :class="isActive(link) ? 'is-active text-primary' : 'text-content-secondary hover:bg-surface-hover hover:text-content'"
        >
          {{ link.title }}
        </RouterLink>
        <div ref="moreBox">
          <button
            class="relative flex cursor-pointer items-center gap-1 rounded-md px-2 py-1.5 text-sm whitespace-nowrap transition-colors hover:bg-surface-hover hover:text-content lg:px-3"
            :class="moreActive ? 'is-active text-primary' : 'text-content-secondary'"
            :aria-expanded="moreOpen"
            @click="moreOpen = !moreOpen"
          >
            Ещё <ChevronDown class="size-3.5 transition-transform" :class="moreOpen ? 'rotate-180' : ''" />
          </button>
          <div
            v-if="moreOpen"
            class="absolute top-full left-0 z-50 mt-1 grid max-h-[calc(100dvh-4.5rem)] w-[30rem] grid-cols-2 gap-x-3 overflow-y-auto rounded-lg border border-border-default bg-surface-elevated p-3 shadow-lg"
          >
            <div v-for="g in GROUPS" :key="g.id" class="flex min-w-0 flex-col">
              <span class="text-hint px-2 pb-1 text-xs font-medium tracking-wider uppercase">{{ g.verb }}</span>
              <RouterLink
                v-for="m in g.sections"
                :key="m.name"
                :to="{ name: m.name }"
                class="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-surface-hover"
                :class="isActive(m) ? 'bg-primary-muted text-primary' : ''"
              >
                <component :is="m.icon" class="size-4 shrink-0 text-primary" /> {{ m.title }}
              </RouterLink>
            </div>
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
    class="app-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-border-default bg-surface-elevated/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
  >
    <div ref="moreBoxMobile" class="relative grid grid-cols-4">
      <span
        class="nav-indicator absolute top-0 h-0.5 rounded-full bg-primary"
        :class="mobile.animate.value ? 'transition-all duration-300 ease-[cubic-bezier(.2,.8,.2,1)]' : ''"
        :style="{
          left: `${mobile.box.value.left + mobile.box.value.width / 2 - 14}px`,
          width: '28px',
          opacity: mobile.box.value.visible ? 1 : 0
        }"
      />
      <RouterLink
        :to="{ name: RouteName.HomePage }"
        class="flex flex-col items-center gap-0.5 py-2 text-[11px] text-content-tertiary"
        exact-active-class="is-active !text-primary"
      >
        <House class="size-5" /> Главная
      </RouterLink>
      <RouterLink
        v-for="g in GROUPS"
        :key="g.id"
        :to="{ name: g.name }"
        class="flex flex-col items-center gap-0.5 py-2 text-[11px]"
        :class="group?.id === g.id ? 'is-active text-primary' : 'text-content-tertiary'"
      >
        <component :is="g.icon" class="size-5" /> {{ g.label }}
      </RouterLink>
      <button
        class="flex cursor-pointer flex-col items-center gap-0.5 py-2 text-[11px]"
        :class="moreOpen ? 'text-primary' : 'text-content-tertiary'"
        :aria-expanded="moreOpen"
        @click="moreOpen = !moreOpen"
      >
        <Ellipsis class="size-5" /> Ещё
      </button>
      <div
        v-if="moreOpen"
        class="absolute right-2 bottom-full mb-2 flex w-60 flex-col rounded-lg border border-border-default bg-surface-elevated p-1 shadow-lg"
      >
        <RouterLink
          v-for="m in quick"
          :key="m.name"
          :to="{ name: m.name }"
          class="tap flex items-center gap-2 rounded-md px-3 py-2.5 text-sm hover:bg-surface-hover"
          :class="isActive(m) ? 'bg-primary-muted text-primary' : ''"
        >
          <component :is="m.icon" class="size-4 text-primary" /> {{ m.title }}
        </RouterLink>
      </div>
    </div>
  </nav>
  <SearchPalette v-model:open="searchOpen" />
</template>
