<script setup lang="ts">
import { computed, ref } from 'vue'
import { useIntersectionObserver, useMediaQuery } from '@vueuse/core'
import { RouterLink } from 'vue-router'
import { isGuard, type HemaTerm } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { useLastInView } from '@/composables/useLastInView'
import { useMasteryStore } from '@/stores/mastery'
import { heightLabels } from '@/utils/labels'
import { scenes } from '@/fencing/scenes'
import { PLATES, plateUrl } from '@/data/plates'
import FencingScene from '@/components/FencingScene.vue'
import MasteryRing from '@/components/MasteryRing.vue'

const props = defineProps<{ term: HemaTerm }>()

const mastery = useMasteryStore()

const to = computed(() => ({
  name: isGuard(props.term) ? RouteName.GuardPage : RouteName.TechniquePage,
  params: { id: props.term.id }
}))

const scene = computed(() => scenes[props.term.id])
const hovered = ref(false)

// В списках карточек много, поэтому на компьютере анимация — только по наведению.
// На телефоне наводить нечем: играет карточка, которая последней почти целиком появилась на экране.
// Только одна: несколько анимаций сразу тормозят
const touch = useMediaQuery('(hover: none)')
const card = ref<{ $el: HTMLElement }>()
const inView = ref(false)
useIntersectionObserver(
  () => (touch.value ? card.value?.$el : undefined),
  ([entry]) => (inView.value = (entry?.intersectionRatio ?? 0) >= 0.75),
  { threshold: [0, 0.75, 1] }
)
const lastInView = useLastInView(inView)
// Касание тоже вызывает mouseenter, поэтому на телефоне наведение не учитываем
const active = computed(() => (touch.value ? lastInView.value : hovered.value))

/** Гравюра из трактата; без сети новая картинка не загрузится — тогда карточка обходится без неё */
const plate = computed(() => PLATES[props.term.id]?.[0])
const plateFailed = ref(false)

const height = computed(() => (props.term.height ? heightLabels[props.term.height] : null))
</script>

<template>
  <RouterLink
    ref="card"
    v-reveal
    :to="to"
    class="card card-hover group flex flex-col gap-2 p-4"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
  >
    <FencingScene
      v-if="scene"
      :scene="scene"
      :active="active"
      compact
      class="-mx-1 -mt-1 aspect-[16/9] overflow-hidden rounded-md bg-surface"
    />
    <div class="flex items-start justify-between gap-2">
      <div>
        <div class="font-serif text-xl font-semibold group-hover:text-primary">
          {{ term.name.original }}
        </div>
        <div class="text-muted text-sm">{{ term.name.ru }}</div>
      </div>
      <MasteryRing v-if="mastery.scoreOf(term.id)" :score="mastery.scoreOf(term.id)" :due="mastery.isDue(term.id)" :size="36" />
    </div>
    <p class="text-muted text-sm leading-relaxed">
      <img
        v-if="plate && !plateFailed"
        :src="plateUrl(plate, true)"
        alt=""
        width="240"
        height="180"
        loading="lazy"
        decoding="async"
        class="float-right ml-3 mt-1 h-auto w-20 rounded-sm border border-border-default"
        @error="plateFailed = true"
      />
      {{ term.summary }}
    </p>
    <div v-if="height" class="text-hint mt-auto pt-1 text-xs">{{ height }}</div>
  </RouterLink>
</template>
