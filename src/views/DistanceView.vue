<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowLeftRight, Lightbulb, Play } from 'lucide-vue-next'
import { DIST_MAX, DIST_MIN, PHASES, PHASE_SOURCES, ZONES, zoneAt, type Zone } from '@/data/phases'
import { distanceScene } from '@/fencing/distanceLab'
import { scenes } from '@/fencing/scenes'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import FencingScene from '@/components/FencingScene.vue'
import SceneCanvas from '@/components/SceneCanvas.vue'
import SourceList from '@/components/SourceList.vue'
import TermChip from '@/components/TermChip.vue'

const hema = useHemaStore()

const distance = ref(2.2)
const zone = computed(() => zoneAt(distance.value))
const lab = computed(() => distanceScene(distance.value))

/** Доля шкалы для полосы зон */
const share = (z: Zone) => ((z.to - z.from) / (DIST_MAX - DIST_MIN)) * 100
const marker = computed(() => ((distance.value - DIST_MIN) / (DIST_MAX - DIST_MIN)) * 100)
const jump = (z: Zone) => (distance.value = Math.round(((z.from + z.to) / 2) * 20) / 20)

const demoTerm = computed(() => hema.getTerm(zone.value.demo))
</script>

<template>
  <div class="flex flex-col gap-8">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Фазы боя и дистанция</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Что можно сделать, зависит от того, насколько близко противник. Двигайте ползунок: бойцы сходятся и
        расходятся, а ниже — как эта дистанция называется в школах и какие приёмы на ней работают.
      </p>
    </header>

    <!-- Интерактивная дистанция -->
    <section class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      <div class="card flex min-w-0 flex-col gap-4 p-3 sm:p-4">
        <div class="aspect-[16/8] w-full overflow-hidden rounded-md bg-surface">
          <SceneCanvas :scene="lab" :time="0" :trail="false" :span="DIST_MAX" />
        </div>

        <div class="flex flex-col gap-2 px-1">
          <label for="dist" class="flex items-center justify-between gap-2 text-sm">
            <span class="flex items-center gap-1.5 font-medium">
              <ArrowLeftRight class="size-4 text-primary" /> Расстояние между бойцами
            </span>
            <span class="font-mono tabular-nums">{{ distance.toFixed(2) }} м</span>
          </label>
          <input
            id="dist"
            v-model.number="distance"
            type="range"
            :min="DIST_MIN"
            :max="DIST_MAX"
            step="0.05"
            class="w-full cursor-pointer accent-[var(--primary)]"
          />
          <!-- Полоса зон -->
          <div class="relative">
            <div class="flex h-2.5 overflow-hidden rounded-full">
              <button
                v-for="z in ZONES"
                :key="z.id"
                type="button"
                class="h-full cursor-pointer transition-opacity"
                :class="[z.tone, zone.id === z.id ? 'opacity-100' : 'opacity-35 hover:opacity-70']"
                :style="{ width: `${share(z)}%` }"
                :title="z.name"
                :aria-label="z.name"
                @click="jump(z)"
              />
            </div>
            <div
              class="pointer-events-none absolute -top-1 h-4.5 w-1 -translate-x-1/2 rounded-full bg-content"
              :style="{ left: `${marker}%` }"
            />
          </div>
          <!-- Подписи зон: кнопками, чтобы узкая зона не обрезала название -->
          <div class="flex flex-wrap gap-1.5 pt-1">
            <button
              v-for="z in ZONES"
              :key="z.id"
              type="button"
              class="flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition-colors"
              :class="zone.id === z.id ? 'border-border-focus font-semibold text-content' : 'border-border-default text-hint hover:text-content'"
              :aria-pressed="zone.id === z.id"
              @click="jump(z)"
            >
              <span class="size-2 rounded-full" :class="z.tone" /> {{ z.name }}
            </button>
          </div>
          <p class="text-hint text-xs">
            Расстояние — от центра одной стойки до центра другой. Длина меча около 1,2 м, руки добавляют ещё
            полметра.
          </p>
        </div>
      </div>

      <!-- Что на этой дистанции -->
      <aside :key="zone.id" class="flex min-w-0 flex-col gap-4">
        <div class="card flex flex-col gap-3 p-4">
          <div class="flex items-center gap-2">
            <span class="size-3 shrink-0 rounded-full" :class="zone.tone" />
            <h2 class="text-xl font-semibold">{{ zone.name }}</h2>
            <span class="text-hint ml-auto text-xs whitespace-nowrap">
              {{ zone.from.toFixed(1) }}–{{ zone.to.toFixed(1) }} м
            </span>
          </div>
          <p class="text-sm leading-relaxed">{{ zone.text }}</p>
          <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            <dt class="text-hint">Немецкая школа</dt>
            <dd class="font-medium">{{ zone.phase.german }}</dd>
            <dt class="text-hint">Фиоре</dt>
            <dd class="font-medium">{{ zone.phase.fiore }}</dd>
          </dl>
          <p class="flex gap-2 rounded-md bg-primary-muted/60 p-2.5 text-sm">
            <Lightbulb class="mt-0.5 size-4 shrink-0 text-primary" /> {{ zone.tip }}
          </p>
        </div>

        <div class="card flex flex-col gap-3 p-4">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Что здесь работает</h3>
          <div class="flex flex-wrap gap-2">
            <TermChip v-for="id in zone.actions" :key="id" :id="id" />
          </div>
        </div>
      </aside>
    </section>

    <!-- Пример -->
    <section v-if="scenes[zone.demo]" class="card flex flex-col gap-3 p-3 sm:p-4">
      <div class="flex flex-wrap items-center justify-between gap-2 px-1">
        <h2 class="flex items-center gap-2 font-semibold">
          <Play class="size-4 text-primary" /> Пример: {{ zone.name.toLowerCase() }} дистанция
        </h2>
        <RouterLink
          v-if="demoTerm"
          :to="{ name: RouteName.TechniquePage, params: { id: demoTerm.id } }"
          class="text-sm font-medium text-primary hover:underline"
        >
          {{ demoTerm.name.original }} · {{ demoTerm.name.ru }}
        </RouterLink>
      </div>
      <div class="mx-auto w-full max-w-2xl">
        <FencingScene :key="zone.demo" :scene="scenes[zone.demo]" />
      </div>
    </section>

    <!-- Фазы в школах -->
    <section class="flex flex-col gap-3">
      <h2 class="text-xl font-semibold">Фазы боя в трёх школах</h2>
      <div class="grid gap-4 md:grid-cols-3">
        <article v-for="s in PHASES" :key="s.id" v-reveal class="card flex flex-col gap-3 p-4">
          <h3 class="font-serif text-xl font-semibold">{{ s.school }}</h3>
          <ol class="flex flex-col gap-2.5">
            <li v-for="(p, i) in s.phases" :key="p.original" class="flex gap-3">
              <span
                class="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-muted text-xs font-semibold text-primary"
              >
                {{ i + 1 }}
              </span>
              <div class="flex min-w-0 flex-col gap-0.5">
                <span class="text-sm">
                  <span class="font-semibold">{{ p.original }}</span>
                  <span class="text-hint"> · {{ p.name }}</span>
                </span>
                <span class="text-muted text-sm leading-relaxed">{{ p.text }}</span>
              </div>
            </li>
          </ol>
          <p v-if="s.note" class="text-hint mt-auto border-t border-border-default pt-2 text-xs leading-relaxed">
            {{ s.note }}
          </p>
        </article>
      </div>
    </section>

    <SourceList
      :sources="PHASE_SOURCES"
      note="Границы зон в метрах — ориентир для учебника, а не цифры из трактатов: у каждого бойца они свои."
    />
  </div>
</template>
