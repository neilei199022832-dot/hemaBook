<script setup lang="ts">
import { ref } from 'vue'
import { onClickOutside } from '@vueuse/core'

withDefaults(defineProps<{ placement?: 'bottom-start' | 'bottom-end' }>(), {
  placement: 'bottom-end'
})

const isOpen = ref(false)
const root = ref<HTMLElement | null>(null)

onClickOutside(root, () => (isOpen.value = false))

const close = () => (isOpen.value = false)
</script>

<template>
  <div ref="root" class="relative">
    <div @click="isOpen = !isOpen">
      <slot name="trigger" :is-open="isOpen" />
    </div>
    <Transition
      enter-from-class="opacity-0 -translate-y-1"
      leave-to-class="opacity-0 -translate-y-1"
      enter-active-class="transition duration-150"
      leave-active-class="transition duration-100"
    >
      <div
        v-if="isOpen"
        class="card absolute top-full z-50 mt-2 p-2"
        :class="placement === 'bottom-end' ? 'right-0' : 'left-0'"
      >
        <slot :close="close" />
      </div>
    </Transition>
  </div>
</template>
