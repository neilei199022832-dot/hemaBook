<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Crosshair, Link2, Play, Shield } from 'lucide-vue-next'
import { OPENINGS, OPENING_RULES, OPENING_SOURCES, type Opening } from '@/data/openings'
import { SCALE } from '@/fencing/render'
import { inGuard } from '@/fencing/poses'
import type { Scene } from '@/fencing/types'
import { scenes } from '@/fencing/scenes'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import FencingScene from '@/components/FencingScene.vue'
import SceneCanvas from '@/components/SceneCanvas.vue'
import SourceList from '@/components/SourceList.vue'
import TermChip from '@/components/TermChip.vue'

const hema = useHemaStore()
const route = useRoute()
const router = useRouter()

/** Выбранная зона — в адресе (?o=upper-left), чтобы им можно было поделиться */
const current = computed(() => OPENINGS.find((o) => o.id === route.query.o) ?? OPENINGS[1])
const pick = (o: Opening) => router.replace({ query: { o: o.id } })

/** Противник в средней стойке, вид спереди — так, как вы его видите */
const front: Scene = { frames: [{ me: inGuard('neutral') }] }

/** Зоны на экране: пояс на высоте 1 м, вертикаль — через центр. Его правая сторона — слева от вас */
const cos = Math.cos((5 * Math.PI) / 180)
const BELT = -1.0 * cos * SCALE
const TOP = -1.96 * cos * SCALE
const BOTTOM = -0.04 * SCALE
const HALF = 0.62 * SCALE
const rect = (o: Opening) => ({
  x: o.side === 'right' ? -HALF : 0,
  y: o.level === 'upper' ? TOP : BELT,
  width: HALF,
  height: o.level === 'upper' ? BELT - TOP : BOTTOM - BELT
})
const label = (o: Opening) => {
  const r = rect(o)
  return { x: r.x + (o.side === 'right' ? 26 : r.width - 26), y: r.y + 34 }
}
const num = (o: Opening) => OPENINGS.indexOf(o) + 1

const demoTerm = computed(() => hema.getTerm(current.value.demo))
const coverTerm = computed(() => hema.getTerm(current.value.cover.id))
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Четыре зоны</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Немецкая школа делит противника на четыре цели — <i>vier Blößen</i>. Нажмите на зону на фигуре:
        чем её атаковать, что делать из связки и какая стойка её закрывает.
      </p>
    </header>

    <section class="grid gap-5 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)] lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <!-- Фигура спереди -->
      <div class="card flex flex-col gap-2 p-3">
        <div class="text-hint flex justify-between px-1 text-xs">
          <span>его правая</span>
          <span>его левая</span>
        </div>
        <div class="mx-auto aspect-[2/2.38] w-full max-w-[300px]">
          <SceneCanvas :scene="front" :time="0" :trail="false" front blue>
            <line :x1="-HALF" :x2="HALF" :y1="BELT" :y2="BELT" class="stroke-content-tertiary" stroke-width="3" stroke-dasharray="10 8" />
            <line x1="0" x2="0" :y1="TOP" :y2="BOTTOM" class="stroke-content-tertiary" stroke-width="3" stroke-dasharray="10 8" />
            <g
              v-for="o in OPENINGS"
              :key="o.id"
              role="button"
              tabindex="0"
              class="group cursor-pointer outline-none"
              :aria-label="o.name"
              :aria-pressed="current.id === o.id"
              @click="pick(o)"
              @keydown.enter.prevent="pick(o)"
              @keydown.space.prevent="pick(o)"
            >
              <rect
                v-bind="rect(o)"
                rx="14"
                class="transition-[fill-opacity,stroke-opacity]"
                :class="
                  current.id === o.id
                    ? 'fill-primary stroke-primary [fill-opacity:0.28] [stroke-opacity:1]'
                    : 'fill-primary stroke-primary [fill-opacity:0] [stroke-opacity:0] group-hover:[fill-opacity:0.12] group-focus-visible:[stroke-opacity:0.8]'
                "
                stroke-width="4"
              />
              <circle :cx="label(o).x" :cy="label(o).y" r="20" :class="current.id === o.id ? 'fill-primary' : 'fill-surface-active'" />
              <text
                :x="label(o).x"
                :y="label(o).y + 8"
                text-anchor="middle"
                font-size="24"
                font-weight="600"
                :class="current.id === o.id ? 'fill-content-inverse' : 'fill-content'"
              >
                {{ num(o) }}
              </text>
            </g>
          </SceneCanvas>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="o in OPENINGS"
            :key="o.id"
            type="button"
            class="cursor-pointer rounded-md border px-2 py-1.5 text-left text-xs transition-colors sm:text-sm"
            :class="current.id === o.id ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus'"
            @click="pick(o)"
          >
            {{ num(o) }}. {{ o.name }}
          </button>
        </div>
      </div>

      <!-- Описание зоны -->
      <article :key="current.id" class="flex min-w-0 flex-col gap-4">
        <div class="card flex flex-col gap-2 p-4">
          <h2 class="font-serif text-2xl font-semibold">{{ num(current) }}. {{ current.name }}</h2>
          <p class="text-hint text-sm">На фигуре — {{ current.where }}. Цели: {{ current.targets }}.</p>
          <p class="text-sm leading-relaxed">{{ current.text }}</p>
        </div>

        <div class="grid gap-4 lg:grid-cols-2">
          <section class="card flex flex-col gap-3 p-4">
            <h3 class="flex items-center gap-2 font-semibold"><Crosshair class="size-4 text-primary" /> Чем атаковать</h3>
            <div class="flex flex-wrap gap-2">
              <TermChip v-for="id in current.attacks" :key="id" :id="id" />
            </div>
          </section>

          <section class="card flex flex-col gap-2 p-4">
            <h3 class="flex items-center gap-2 font-semibold"><Link2 class="size-4 text-primary" /> Из связки</h3>
            <p class="text-muted text-sm leading-relaxed">{{ current.fromBind.text }}</p>
            <div><TermChip :id="current.fromBind.id" /></div>
          </section>

          <section class="card flex flex-col gap-2 p-4 lg:col-span-2">
            <h3 class="flex items-center gap-2 font-semibold"><Shield class="size-4 text-primary" /> Что её закрывает</h3>
            <p class="text-muted text-sm leading-relaxed">{{ current.cover.text }}</p>
            <div v-if="coverTerm"><TermChip :id="coverTerm.id" /></div>
          </section>
        </div>
      </article>
    </section>

    <section v-if="scenes[current.demo]" class="card flex flex-col gap-3 p-3 sm:p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 class="flex items-center gap-2 font-semibold"><Play class="size-4 text-primary" /> Пример атаки</h2>
        <RouterLink
          v-if="demoTerm"
          :to="{ name: RouteName.TechniquePage, params: { id: demoTerm.id } }"
          class="text-sm font-medium text-primary hover:underline"
        >
          {{ demoTerm.name.original }} · {{ demoTerm.name.ru }}
        </RouterLink>
      </div>
      <div class="mx-auto w-full max-w-2xl">
        <FencingScene :key="current.demo" :scene="scenes[current.demo]" />
      </div>
    </section>

    <section class="grid gap-3 md:grid-cols-3">
      <div v-for="r in OPENING_RULES" :key="r.title" v-reveal class="card flex flex-col gap-1.5 p-4">
        <h2 class="text-sm font-semibold">{{ r.title }}</h2>
        <p class="text-muted text-sm leading-relaxed">{{ r.text }}</p>
      </div>
    </section>

    <SourceList :sources="OPENING_SOURCES" />
  </div>
</template>
