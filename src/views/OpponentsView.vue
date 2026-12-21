<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { Swords } from 'lucide-vue-next'
import OpponentAvatar from '@/components/OpponentAvatar.vue'
import { LEVEL_LABEL, OPPONENTS } from '@/simulator/opponents'
import { characterOf } from '@/simulator/characters'
import { SIM_GUARDS } from '@/simulator/graph'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import { useOpponentsStore } from '@/stores/opponents'

const hema = useHemaStore()
const records = useOpponentsStore()
const guardName = (key: string) => {
  const g = SIM_GUARDS.find((x) => x.key === key)
  return g ? (hema.getGuard(g.term)?.name.original ?? key) : key
}
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Противники</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Фехтовальщики с разными характерами. Каждый ведёт бой по-своему: один ждёт и защищается, другой давит, третий
        финтит. Сражайтесь с ними пошагово — после каждого хода видно, верным ли было решение. Персонажи вымышленные.
      </p>
    </header>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink
        v-for="o in OPPONENTS"
        :key="o.id"
        v-reveal
        :to="{ name: RouteName.OpponentPage, params: { id: o.id } }"
        class="card card-hover group flex flex-col gap-3 p-4"
      >
        <div class="flex items-center gap-3">
          <OpponentAvatar :opponent="o" :size="72" />
          <div class="min-w-0">
            <div class="font-serif text-lg font-semibold group-hover:text-primary">{{ o.name }}</div>
            <div class="text-hint text-xs">{{ o.title }}</div>
            <div class="mt-1 flex items-center gap-0.5" :title="LEVEL_LABEL[o.level]">
              <span
                v-for="n in 5"
                :key="n"
                class="h-1.5 w-3 rounded-full"
                :class="n <= o.level ? '' : 'bg-surface-muted'"
                :style="n <= o.level ? { background: o.color } : undefined"
              />
              <span class="text-hint ml-1.5 text-[11px]">{{ LEVEL_LABEL[o.level] }}</span>
            </div>
          </div>
        </div>
        <p class="text-muted text-sm leading-relaxed">{{ o.bio }}</p>
        <p class="rounded-md bg-surface-muted px-3 py-2 text-sm italic">«{{ o.lines.intro[0] }}»</p>
        <div class="text-hint mt-auto flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>{{ characterOf(o.character).name }} · {{ guardName(o.guard) }}</span>
          <span v-if="records.recordOf(o.id).win + records.recordOf(o.id).loss + records.recordOf(o.id).double">
            Счёт {{ records.recordOf(o.id).win }}–{{ records.recordOf(o.id).loss }}
          </span>
          <span v-else class="flex items-center gap-1 font-medium text-primary"><Swords class="size-3.5" /> Сразиться</span>
        </div>
      </RouterLink>
    </div>
  </div>
</template>
