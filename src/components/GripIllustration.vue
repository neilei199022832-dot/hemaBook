<script setup lang="ts">
import { computed } from 'vue'
import type { GripId } from '@/models/hema'
import { gripArt } from '@/data/gripArt'

const props = defineProps<{ grip: GripId }>()
const art = computed(() => gripArt(props.grip))
</script>

<template>
  <svg viewBox="0 0 340 130" class="block h-auto w-full" role="img" :aria-label="grip" v-html="art" />
</template>
