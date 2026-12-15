<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { CircleHelp, Pause, Play } from 'lucide-vue-next'
import { frameMetrics, type PoseFrame, type StrikeAnalysis } from '@/camera/analyze'
import { drawSkeleton } from '@/camera/draw'
import { STATUS } from '@/camera/hud'

/** Результат разбора удара: проверки и повтор записи скелетом по кадрам */
const props = defineProps<{ result: StrikeAnalysis; recorded: PoseFrame[]; mirror: boolean }>()

const hitFrame = () => (props.result.found ? props.result.hit : 0)
const replay = ref<HTMLCanvasElement>()
const replayIndex = ref(hitFrame())
const replaying = ref(false)
let replayTimer = 0
const replayFrame = computed(() => props.recorded[replayIndex.value] ?? null)

function drawReplay() {
  const c = replay.value
  const f = replayFrame.value
  if (!c || !f) return
  const w = 640
  const h = Math.round(w / f.aspect)
  if (c.width !== w) c.width = w
  if (c.height !== h) c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#0f172a'
  ctx.fillRect(0, 0, w, h)
  const r = props.result
  if (r?.found && replayIndex.value !== r.hit) {
    const hf = props.recorded[r.hit]
    drawSkeleton(ctx, hf.img, hf.world, { dim: true, mirror: props.mirror, angles: null })
  }
  const m = frameMetrics(f)
  drawSkeleton(ctx, f.img, f.world, { mirror: props.mirror, angles: m?.side ? { l: m.elbowL, r: m.elbowR } : null })
}
// Новая запись открывается на моменте удара
watch(() => props.result, () => (replayIndex.value = hitFrame()))
watch([replayIndex, () => props.result], () => nextTick(drawReplay))
onMounted(drawReplay)

function toggleReplay() {
  replaying.value = !replaying.value
  window.clearInterval(replayTimer)
  if (!replaying.value) return
  if (replayIndex.value >= props.recorded.length - 1) replayIndex.value = 0
  replayTimer = window.setInterval(() => {
    if (replayIndex.value >= props.recorded.length - 1) {
      replaying.value = false
      window.clearInterval(replayTimer)
      return
    }
    replayIndex.value++
  }, 130)
}
onBeforeUnmount(() => window.clearInterval(replayTimer))
</script>

<template>
  <section class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
    <div class="card flex min-w-0 flex-col gap-3 p-4">
      <h2 class="text-xl font-semibold">Разбор удара</h2>
      <p v-if="!result.found" class="text-muted flex gap-2 text-sm">
        <CircleHelp class="mt-0.5 size-4 shrink-0" /> {{ result.reason }}
      </p>
      <ul v-else class="flex flex-col gap-3">
        <li v-for="c in result.checks" :key="c.id" class="flex gap-3">
          <component :is="STATUS[c.status].icon" class="mt-0.5 size-5 shrink-0" :class="STATUS[c.status].cls" />
          <div class="flex min-w-0 flex-col gap-0.5">
            <span class="text-sm">
              <span class="font-semibold">{{ c.title }}</span>
              <span class="text-hint"> · {{ c.value }}</span>
            </span>
            <span class="text-muted text-sm leading-relaxed">{{ c.text }}</span>
          </div>
        </li>
      </ul>
      <p class="text-hint text-xs">
        Цифры приблизительные: модель угадывает суставы по видео. Смотрите на них как на подсказку, а не на оценку.
      </p>
    </div>
    <div v-if="recorded.length" class="card flex min-w-0 flex-col gap-3 p-3">
      <canvas ref="replay" class="aspect-video w-full rounded-md bg-slate-900" />
      <div class="flex items-center gap-2">
        <button class="btn-ghost border border-border-default p-2" :aria-label="replaying ? 'Пауза' : 'Повтор'" @click="toggleReplay">
          <component :is="replaying ? Pause : Play" class="size-4" />
        </button>
        <input
          v-model.number="replayIndex"
          type="range"
          min="0"
          :max="recorded.length - 1"
          class="min-w-0 flex-1 accent-[var(--primary)]"
          aria-label="Кадр записи"
        />
        <button v-if="result.found" class="btn-ghost border border-border-default px-2.5 py-1.5 text-sm" @click="replayIndex = result.hit">
          Удар
        </button>
      </div>
      <p class="text-hint text-xs">Повтор в замедлении. Бледный скелет — момент удара.</p>
    </div>
  </section>
</template>
