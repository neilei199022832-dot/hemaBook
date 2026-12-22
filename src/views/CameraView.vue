<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Camera, CameraOff, Circle, Hand, Maximize, Minimize, Play, RefreshCw, Square, SwitchCamera } from 'lucide-vue-next'
import type { HudStatus } from '@/camera/hud'
import { CAMERA_STRIKES as STRIKES } from '@/camera/strikes'
import { useDrill } from '@/camera/useDrill'
import { useGesture } from '@/camera/useGesture'
import { useImmersive } from '@/camera/useImmersive'
import { usePoseCamera } from '@/camera/usePoseCamera'
import { useStrikeRecording } from '@/camera/useStrikeRecording'
import { useVoice } from '@/camera/useVoice'
import { scenes } from '@/fencing/scenes'
import { isGuard, type Technique } from '@/models/hema'
import { RouteName } from '@/models/RouteName'
import { useHemaStore } from '@/stores/hema'
import { useJournalStore } from '@/stores/journal'
import FencingScene from '@/components/FencingScene.vue'
import CameraHud from '@/components/camera/CameraHud.vue'
import DrillResults from '@/components/camera/DrillResults.vue'
import DrillSettings from '@/components/camera/DrillSettings.vue'
import HowItWorks from '@/components/camera/HowItWorks.vue'
import LivePanel from '@/components/camera/LivePanel.vue'
import StrikeResult from '@/components/camera/StrikeResult.vue'
import TargetThumb from '@/components/camera/TargetThumb.vue'

const hema = useHemaStore()
const route = useRoute()
const router = useRouter()

// ── Режим: тренировка по командам или разбор одного удара (?mode=analyze) ──
type Mode = 'drill' | 'analyze'
const mode = computed<Mode>(() => (route.query.mode === 'analyze' || route.query.t ? 'analyze' : 'drill'))
const setMode = (m: Mode) => {
  stopDrill()
  router.replace({ query: m === 'analyze' ? { mode: 'analyze', t: strikeId.value } : {} })
}

/** Выбранный удар для разбора — в адресе (?t=zornhau) */
const strikes = computed(() =>
  STRIKES.map((id) => hema.getTechnique(id)).filter((t): t is Technique => !!t && !!scenes[t.id])
)
const strikeId = computed(() => (STRIKES.includes(String(route.query.t)) ? String(route.query.t) : 'oberhau'))
const pickStrike = (id: string) => router.replace({ query: { mode: 'analyze', t: id } })

// ── Части: голос, полный экран, камера с моделью, запись удара, тренировка, жест ──
const { say, beep } = useVoice()
const { stage, isFullscreen, fallbackFull, immersive, setImmersive } = useImmersive()
const { state, error, facing, mirror, video, canvas, live, liveMetrics, liveBlade, liveGuard, stance, forgetMoves, fullBody, tooSmall, start, stopStream, flip } =
  usePoseCamera({
    onStart: () => void setImmersive(true),
    onFrame: (frame, blade, strikes, now) => {
      trackGesture(frame.img, now)
      recordFrame(frame, blade, now)
      drillTick(now, strikes)
    },
    onLost: () => resetGesture()
  })
const isOn = () => state.value === 'on'
const { countdown, recording, result, recorded, showVerdict, record, recordFrame, cancelRecording } = useStrikeRecording({
  isOn,
  strikeId: () => strikeId.value,
  say,
  beep
})
const { drillPick, drillCount, togglePick, drillPool, drill, drillItem, drillActive, drillScore, startDrill, stopDrill, drillTick } =
  useDrill({ isOn, fullBody: () => fullBody.value, stance: () => stance.value, forgetMoves, say, beep })
const { gestureOn, gestureProgress, resetGesture, trackGesture } = useGesture(
  () => gestureWanted.value,
  () => (mode.value === 'analyze' ? void record() : startDrill())
)

// ── Журнал: тренировка по командам — одной записью, разборы ударов подряд складываются ──
const journal = useJournalStore()
let drillStart = 0
// Сразу, а не после отрисовки: при уходе со страницы тренировка останавливается и тоже должна записаться
watch(
  drillActive,
  (on) => {
    if (on) return (drillStart = Date.now())
    const done = drill.value.results
    if (!done.length) return
    const missed = done.filter((r) => !r.ok).map((r) => r.item.id)
    journal.add({
      kind: 'camera',
      title: 'по командам',
      seconds: (Date.now() - drillStart) / 1000,
      actions: done.length,
      errors: missed.length,
      missed: [...new Set(missed)]
    })
  },
  { flush: 'sync' }
)
/** Отсчёт, запись и взгляд на итог — около десяти секунд на удар */
const STRIKE_SEC = 10
watch(result, (r) => {
  if (!r?.found) return
  const bad = r.checks.some((c) => c.status === 'bad')
  journal.add(
    {
      kind: 'camera',
      title: hema.getTerm(strikeId.value)?.name.original ?? strikeId.value,
      seconds: STRIKE_SEC,
      actions: 1,
      errors: bad ? 1 : 0,
      missed: bad ? [strikeId.value] : []
    },
    true
  )
})

/** Жест запускает запись удара или тренировку; во время самой тренировки он не нужен */
const gestureWanted = computed(
  () =>
    gestureOn.value &&
    fullBody.value &&
    !recording.value &&
    !countdown.value &&
    (mode.value === 'analyze' || drill.value.phase === 'idle' || drill.value.phase === 'done')
)

function stop() {
  stopStream()
  stopDrill()
  cancelRecording()
  state.value = 'off'
  live.value = null
  liveMetrics.value = null
  void setImmersive(false)
}

// ── Табло ──
const status = computed<HudStatus>(() => {
  const d = drill.value
  if (countdown.value) return { tone: 'amber', text: 'Приготовьтесь', hint: 'Возьмите меч и встаньте в стойку' }
  if (recording.value) return { tone: 'blue', text: 'Запись — бейте!' }
  if (!live.value) return { tone: 'red', text: 'Не вижу вас', hint: 'Встаньте перед камерой' }
  if (!fullBody.value) return { tone: 'red', text: 'Отойдите дальше', hint: 'В кадре нужны голова и стопы' }
  if (tooSmall.value) return { tone: 'amber', text: 'Подойдите чуть ближе', hint: 'Вы слишком мелко в кадре' }
  if (mode.value === 'drill') {
    if (d.phase === 'success') return { tone: 'green', text: 'Верно!', hint: d.message || undefined }
    if (d.phase === 'fail') return { tone: 'red', text: 'Не то', hint: d.message }
    if (d.phase === 'announce') return { tone: 'blue', text: 'Слушайте команду' }
    if (d.phase === 'wait') return { tone: 'blue', text: drillItem.value?.kind === 'strike' ? 'Ударьте' : 'Примите стойку' }
    if (d.phase === 'done')
      return {
        tone: 'green',
        text: `Готово: ${drillScore.value} из ${d.queue.length}`,
        hint: gestureOn.value ? 'Поднимите руку — ещё раз' : undefined
      }
  }
  if (gestureProgress.value > 0) return { tone: 'green', text: 'Держите руку…' }
  const next = gestureOn.value
    ? 'Поднимите одну руку над головой'
    : mode.value === 'drill'
      ? 'Нажмите «Начать»'
      : 'Нажмите «Записать»'
  if (mode.value === 'analyze' && showVerdict.value && result.value)
    return { tone: 'green', text: 'Готово', hint: `Следующий удар: ${next.toLowerCase()}` }
  return { tone: 'green', text: 'Можно начинать', hint: next }
})

/** Анимация «как должно быть»: в тренировке — текущего упражнения */
const refTerm = computed(() => {
  const id = mode.value === 'drill' ? drillItem.value?.id : strikeId.value
  return id ? hema.getTerm(id) : undefined
})
const refLink = computed(() =>
  refTerm.value
    ? { name: isGuard(refTerm.value) ? RouteName.GuardPage : RouteName.TechniquePage, params: { id: refTerm.value.id } }
    : undefined
)
/** Миниатюра в углу видео: что сейчас выполнить */
const target = computed(() => {
  if (mode.value === 'drill') {
    const d = drillItem.value
    return drillActive.value && d && scenes[d.id] ? { id: d.id, kind: d.kind, name: d.name } : null
  }
  const t = hema.getTechnique(strikeId.value)
  return t && scenes[t.id] ? { id: t.id, kind: 'strike' as const, name: t.name.original } : null
})
const MODES: { id: Mode; label: string }[] = [
  { id: 'drill', label: 'Тренировка по командам' },
  { id: 'analyze', label: 'Разбор удара' }
]
</script>

<template>
  <div class="flex flex-col gap-6">
    <header class="flex flex-col gap-2">
      <h1 class="font-serif text-3xl font-semibold sm:text-4xl">Проверка техники по камере</h1>
      <p class="text-muted max-w-3xl text-sm sm:text-base">
        Камера следит за суставами. В тренировке учебник называет стойку или удар и проверяет, что вы сделали именно
        это. В разборе — измеряет один удар: тот ли это удар, был ли шаг, не завалился ли корпус, а сбоку — выпрямлены ли руки. Видео никуда не
        отправляется.
      </p>
    </header>

    <div class="flex flex-wrap gap-2" role="tablist">
      <button
        v-for="m in MODES"
        :key="m.id"
        role="tab"
        :aria-selected="mode === m.id"
        class="tap cursor-pointer rounded-full border px-3.5 py-1.5 text-sm transition-colors"
        :class="mode === m.id ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus'"
        @click="setMode(m.id)"
      >
        {{ m.label }}
      </button>
    </div>

    <!-- Настройки тренировки -->
    <DrillSettings
      v-if="mode === 'drill'"
      v-model:count="drillCount"
      :pick="drillPick"
      :disabled="drillActive"
      @toggle="togglePick"
    />

    <!-- Выбор удара для разбора -->
    <section v-else class="flex flex-col gap-2">
      <h2 class="text-hint text-xs font-medium tracking-wider uppercase">Что проверяем</h2>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="t in strikes"
          :key="t.id"
          type="button"
          class="tap cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors"
          :class="strikeId === t.id ? 'border-transparent bg-primary text-content-inverse' : 'border-border-default hover:border-border-focus'"
          @click="pickStrike(t.id)"
        >
          {{ t.name.original }}
        </button>
      </div>
    </section>

    <section class="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)]">
      <!-- Камера -->
      <div class="card flex min-w-0 flex-col gap-3 p-3">
        <div
          ref="stage"
          class="@container overflow-hidden bg-slate-950"
          :style="{ '--thumb': immersive ? 'clamp(7rem, 17cqw, 14rem)' : 'clamp(5.5rem, 21cqw, 9rem)' }"
          :class="
            isFullscreen
              ? 'relative h-full w-full'
              : fallbackFull
                ? 'fixed inset-0 z-[60] h-[100dvh] w-screen'
                : 'relative aspect-video w-full rounded-xl'
          "
        >
          <template v-if="state === 'on'">
            <video
              ref="video"
              class="absolute inset-0 h-full w-full object-contain"
              :class="mirror ? '-scale-x-100' : ''"
              playsinline
              muted
            />
            <canvas ref="canvas" class="absolute inset-0 h-full w-full object-contain" />

            <CameraHud
              :mode="mode"
              :immersive="immersive"
              :status="status"
              :gesture-progress="gestureProgress"
              :drill="drill"
              :drill-item="drillItem"
              :drill-active="drillActive"
              :countdown="countdown"
              :verdict="mode === 'analyze' && showVerdict ? result : null"
              :thumb="!!target"
            />

            <!-- Справа сверху: что выполнить, под ним — управление в полноэкранном режиме -->
            <div class="absolute flex flex-col items-end gap-2" :class="immersive ? 'top-4 right-4' : 'top-5 right-5'">
              <TargetThumb v-if="target" v-bind="target" :immersive="immersive" />
              <div v-if="immersive" class="flex flex-col gap-2">
                <button class="rounded-full bg-slate-950/55 p-3 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-slate-900/70" aria-label="Выйти из полноэкранного режима" @click="setImmersive(false)">
                  <Minimize class="size-6" />
                </button>
                <button class="rounded-full bg-slate-950/55 p-3 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-slate-900/70" aria-label="Другая камера" @click="flip">
                  <SwitchCamera class="size-6" />
                </button>
                <button
                  class="rounded-full bg-slate-950/55 p-3 text-white shadow-lg ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-slate-900/70"
                  :aria-label="gestureOn ? 'Выключить запуск жестом' : 'Включить запуск жестом'"
                  :class="gestureOn ? '' : 'opacity-50'"
                  @click="gestureOn = !gestureOn"
                >
                  <Hand class="size-6" />
                </button>
              </div>
            </div>
            <div v-if="immersive" class="absolute bottom-4 left-4 flex gap-2">
              <button
                v-if="mode === 'analyze' && !(showVerdict && result)"
                class="flex items-center gap-2 rounded-full bg-white/95 px-5 py-3 text-lg font-semibold text-slate-900 shadow-[0_12px_36px_-10px_rgb(0_0_0/0.8)] ring-1 ring-black/5 disabled:opacity-50"
                :disabled="recording || !!countdown"
                @click="record"
              >
                <Circle class="size-5 fill-red-500 text-red-500" /> Записать
              </button>
              <button v-if="mode === 'drill' && !drillActive" class="flex items-center gap-2 rounded-full bg-white/95 px-5 py-3 text-lg font-semibold text-slate-900 shadow-[0_12px_36px_-10px_rgb(0_0_0/0.8)] ring-1 ring-black/5 disabled:opacity-50" :disabled="!drillPool.length" @click="startDrill">
                <Play class="size-5" /> Начать
              </button>
              <button v-if="mode === 'drill' && drillActive" class="flex items-center gap-2 rounded-full bg-white/95 px-5 py-3 text-lg font-semibold text-slate-900 shadow-[0_12px_36px_-10px_rgb(0_0_0/0.8)] ring-1 ring-black/5 disabled:opacity-50" @click="stopDrill">
                <Square class="size-5" /> Стоп
              </button>
            </div>
          </template>
          <div v-else class="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-slate-200">
            <template v-if="state === 'loading'">
              <RefreshCw class="size-8 animate-spin" />
              <span class="text-sm">Запускаю камеру и загружаю модель…</span>
            </template>
            <template v-else>
              <CameraOff v-if="state === 'error'" class="size-8 text-red-400" />
              <Camera v-else class="size-8" />
              <span v-if="state === 'error'" class="max-w-md text-sm">{{ error }}</span>
              <button class="btn-primary" @click="start">
                <Camera class="size-4" /> {{ state === 'error' ? 'Попробовать снова' : 'Включить камеру' }}
              </button>
            </template>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <template v-if="mode === 'drill'">
            <button
              v-if="!drillActive"
              class="btn-primary"
              :disabled="state !== 'on' || !drillPool.length"
              :class="state !== 'on' || !drillPool.length ? 'opacity-50' : ''"
              @click="startDrill"
            >
              <Play class="size-4" /> Начать тренировку
            </button>
            <button v-else class="btn-primary" @click="stopDrill"><Square class="size-4" /> Остановить</button>
          </template>
          <button
            v-else
            class="btn-primary"
            :disabled="state !== 'on' || recording || !!countdown"
            :class="state !== 'on' || recording || countdown ? 'opacity-50' : ''"
            @click="record"
          >
            <Circle class="size-4 fill-current" /> Записать удар
          </button>
          <button v-if="state === 'on'" class="btn-ghost border border-border-default" @click="setImmersive(true)">
            <Maximize class="size-4" /> Во весь экран
          </button>
          <label class="tap flex cursor-pointer items-center gap-2 text-sm">
            <input v-model="gestureOn" type="checkbox" class="size-4 accent-[var(--primary)]" />
            Запуск поднятой рукой
          </label>
          <button class="btn-ghost border border-border-default" title="Другая камера" @click="flip">
            <SwitchCamera class="size-4" /> <span class="hidden sm:inline">{{ facing === 'user' ? 'Фронтальная' : 'Основная' }}</span>
          </button>
          <button v-if="state === 'on'" class="btn-ghost ml-auto border border-border-default" @click="stop">
            <CameraOff class="size-4" /> Выключить
          </button>
        </div>
        <p class="text-hint text-xs">
          <template v-if="mode === 'drill'">
            Нажмите «Во весь экран», отойдите, дождитесь зелёной рамки и поднимите одну руку над головой на секунду —
            тренировка начнётся. Учебник назовёт стойку или удар; стойку держите, пока рамка не вспыхнет зелёным.
          </template>
          <template v-else>
            Поднимите одну руку над головой на секунду (или нажмите «Записать»). Три сигнала — возьмите меч и встаньте в
            стойку, затем 3,5 секунды записи: сделайте один удар.
          </template>
        </p>
      </div>

      <!-- Сейчас / как встать -->
      <aside class="flex min-w-0 flex-col gap-4">
        <LivePanel v-if="state === 'on'" :metrics="liveMetrics" :guard="liveGuard" :blade="liveBlade" />

        <div class="card flex flex-col gap-2 p-4 text-sm">
          <h3 class="text-hint text-xs font-medium tracking-wider uppercase">Как поставить камеру</h3>
          <ul class="text-muted list-disc space-y-1 pl-5">
            <li>Перед вами, на высоте пояса или груди, в 2,5–3 м. Камеру закрепите: с рук меч не найти.</li>
            <li>Встаньте лицом к камере или вполоборота. Боком тоже можно — тогда видно и локти.</li>
            <li>В кадре — вы целиком, от головы до стоп, с запасом сверху для меча.</li>
            <li>Свет спереди или сбоку, не из окна за спиной.</li>
            <li>Рукоять держите двумя руками, правая — у крестовины.</li>
          </ul>
        </div>

        <div v-if="refTerm && refLink && scenes[refTerm.id]" class="card flex flex-col gap-2 p-3">
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-hint text-xs font-medium tracking-wider uppercase">Как должно быть</span>
            <RouterLink :to="refLink" class="text-sm font-medium text-primary hover:underline">
              {{ refTerm.name.original }}
            </RouterLink>
          </div>
          <FencingScene :key="refTerm.id" :scene="scenes[refTerm.id]" compact />
        </div>
      </aside>
    </section>

    <DrillResults v-if="mode === 'drill' && drill.results.length" :drill="drill" :score="drillScore" />
    <StrikeResult v-if="mode === 'analyze' && result" :result="result" :recorded="recorded" :mirror="mirror" />
    <HowItWorks />
  </div>
</template>
