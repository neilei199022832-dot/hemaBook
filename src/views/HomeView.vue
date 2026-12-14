<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { TransitionPresets, useTransition } from '@vueuse/core'
import { RouterLink } from 'vue-router'
import {
  ArrowLeftRight,
  ArrowRight,
  Camera,
  Columns2,
  Compass,
  Crosshair,
  Gamepad2,
  GraduationCap,
  Hand,
  ListOrdered,
  Shield,
  Swords,
  Timer
} from 'lucide-vue-next'
import { GRIPS } from '@/data/grips'
import { PRESETS } from '@/combos/presets'
import { RouteName } from '@/models/RouteName'
import InstallCard from '@/components/InstallCard.vue'
import DailyLessonCard from '@/components/DailyLessonCard.vue'
import { useHemaStore } from '@/stores/hema'

const store = useHemaStore()

const total = computed(() => store.allGuards.length + store.allTechniques.length)
/** Прогресс «дорастает» при открытии главной: счётчик и полоса стартуют с нуля */
const started = ref(false)
onMounted(() => requestAnimationFrame(() => (started.value = true)))
const learnedShown = useTransition(() => (started.value ? store.learned.length : 0), {
  duration: 900,
  transition: TransitionPresets.easeOutCubic
})
const progressShown = computed(() => (total.value ? (learnedShown.value / total.value) * 100 : 0))

const sections = computed(() => [
  {
    to: { name: RouteName.GuardsPage },
    icon: Shield,
    title: 'Стойки',
    text: 'Стойки Лихтенауэра и Мейера и двенадцать стоек Фиоре.',
    count: store.visibleGuards.length
  },
  {
    to: { name: RouteName.TechniquesPage },
    icon: Swords,
    title: 'Техника',
    text: 'Удары, мастерские удары, уколы, защиты и работа в связке.',
    count: store.visibleTechniques.length
  },
  {
    to: { name: RouteName.CombosPage },
    icon: ListOrdered,
    title: 'Связки',
    text: 'Известные серии атак из трактатов и конструктор собственных серий.',
    count: PRESETS.length
  },
  {
    to: { name: RouteName.GripsPage },
    icon: Hand,
    title: 'Хваты',
    text: 'Как держать меч: обычный хват, большой палец на плоскости, полумеч и другие.',
    count: GRIPS.length
  },
  {
    to: { name: RouteName.StrategyPage },
    icon: Compass,
    title: 'Стратегия',
    text: 'Как вести бой против защитника, агрессора, финтёра и других типов противника.',
    count: null
  },
  {
    to: { name: RouteName.DistancePage },
    icon: ArrowLeftRight,
    title: 'Фазы и дистанция',
    text: 'Двигайте бойцов ползунком: что работает вне дистанции, на длинной, в связке и в борьбе.',
    count: null
  },
  {
    to: { name: RouteName.OpeningsPage },
    icon: Crosshair,
    title: 'Четыре зоны',
    text: 'Куда бить, что делать из связки и какая стойка закрывает каждую зону.',
    count: null
  },
  {
    to: { name: RouteName.SimulatorPage },
    icon: Gamepad2,
    title: 'Эмулятор боя',
    text: 'Пошаговый поединок: выбирайте действия и ответы, а эмулятор подскажет, что лучше.',
    count: null
  },
  {
    to: { name: RouteName.TrainerPage },
    icon: Timer,
    title: 'Тренажёр реакции',
    text: 'Случайные команды голосом: выполняйте приёмы и отвечайте на действия противника.',
    count: null
  },
  {
    to: { name: RouteName.CameraPage },
    icon: Camera,
    title: 'Проверка по камере',
    text: 'Запишите удар — камера измерит, выпрямлены ли руки, был ли шаг и не завален ли корпус.',
    count: null
  },
  {
    to: { name: RouteName.QuizPage },
    icon: GraduationCap,
    title: 'Самопроверка',
    text: 'Узнайте приём по анимации, вспомните, что ломает стойку и против чего работает удар.',
    count: null
  },
  {
    to: { name: RouteName.ComparePage },
    icon: Columns2,
    title: 'Сравнение школ',
    text: 'Стойки и приёмы Лихтенауэра и Мейера рядом с их аналогами у Фиоре.',
    count: null
  }
])
</script>

<template>
  <div class="flex flex-col gap-12">
    <section class="flex flex-col gap-4 pt-6">
      <h1 class="font-serif text-3xl font-semibold sm:text-6xl">Искусство длинного меча</h1>
      <p class="text-muted max-w-2xl text-lg leading-relaxed">
        Интерактивный учебник по историческому фехтованию (HEMA) на основе немецкой традиции
        Лихтенауэра и итальянской школы Фиоре. Стойки, удары и приёмы связаны между собой: от каждого термина можно перейти к
        тому, что его ломает и чем на него отвечать.
      </p>
      <div class="flex max-w-md flex-col gap-1.5 pt-2">
        <div class="text-hint flex justify-between text-sm">
          <span>Изучено</span>
          <span class="tabular-nums">{{ Math.round(learnedShown) }} из {{ total }}</span>
        </div>
        <div class="h-2 overflow-hidden rounded-full bg-surface-muted">
          <div class="h-full rounded-full bg-primary" :style="{ width: `${progressShown}%` }" />
        </div>
      </div>
    </section>

    <DailyLessonCard />

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <RouterLink
        v-for="s in sections"
        :key="s.title"
        v-reveal
        :to="s.to"
        class="card card-hover group flex flex-col gap-3 p-6"
      >
        <component :is="s.icon" class="size-8 text-primary" />
        <div class="flex items-center gap-2 text-2xl font-semibold">
          {{ s.title }}
          <span v-if="s.count !== null" class="text-hint text-base font-normal">{{ s.count }}</span>
        </div>
        <p class="text-muted">{{ s.text }}</p>
        <div class="mt-auto flex items-center gap-1 text-sm text-primary">
          Открыть
          <ArrowRight class="size-4 transition-transform group-hover:translate-x-1" />
        </div>
      </RouterLink>
    </section>

    <InstallCard />
  </div>
</template>
