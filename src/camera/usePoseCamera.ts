import { computed, nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { P, frameMetrics, type FrameMetrics, type Lm, type PoseFrame } from './analyze'
import { BladeFinder, grabGray, type Blade } from './blade'
import type { GuardKey } from './classify'
import { drawSkeleton } from './draw'
import { loadPose } from './pose'
import type { GuardRead } from './recognize'
import { MoveTracker, type TimedStrike } from './tracker'

export type CameraState = 'off' | 'loading' | 'on' | 'error'

interface Options {
  /** Запуск на телефоне — вызывается прямо в обработчике нажатия */
  onStart: () => void
  /** Человек найден: кадр с точками, клинок и удары, которые закончились к этому кадру */
  onFrame: (frame: PoseFrame, blade: Blade | null, strikes: TimedStrike[], now: number) => void
  /** Человек пропал из кадра */
  onLost: () => void
}

/** Камера и модель позы: поток, распознавание, скелет поверх видео и текущая стойка */
export function usePoseCamera({ onStart, onFrame, onLost }: Options) {
  const state = ref<CameraState>('off')
  const error = ref('')
  const facing = ref<'user' | 'environment'>('environment')
  const mirror = computed(() => facing.value === 'user')
  const video = ref<HTMLVideoElement>()
  const canvas = ref<HTMLCanvasElement>()
  let stream: MediaStream | null = null
  let landmarker: PoseLandmarker | null = null
  let raf = 0
  let lastVideoTime = -1

  const live = shallowRef<PoseFrame | null>(null)
  const liveMetrics = shallowRef<FrameMetrics | null>(null)
  /** Клинок ищем на картинке сами: модель позы меча не видит */
  const finder = new BladeFinder()
  const tracker = new MoveTracker()
  const liveBlade = shallowRef<Blade | null>(null)
  /** На что похожа поза; null — руки движутся */
  const stance = shallowRef<GuardRead | null>(null)
  const liveGuard = ref<GuardKey | null>(null)
  let seenGuard: GuardKey | null = null
  let guardSince = 0

  /** Виден ли человек целиком: голова и обе лодыжки */
  const fullBody = computed(() => {
    const img = live.value?.img
    if (!img) return false
    return [P.nose, P.lAnkle, P.rAnkle].every(
      (i) => (img[i]?.visibility ?? 0) > 0.5 && img[i].y > 0 && img[i].y < 1
    )
  })
  /** Человек слишком мелко в кадре — точки будут неточными */
  const tooSmall = computed(() => {
    const img = live.value?.img
    if (!img) return false
    return Math.max(img[P.lAnkle].y, img[P.rAnkle].y) - img[P.nose].y < 0.38
  })

  // Экран не гаснет, пока камера включена
  let wake: WakeLockSentinel | null = null
  async function keepAwake(on: boolean) {
    try {
      if (on && !wake && 'wakeLock' in navigator) wake = await navigator.wakeLock.request('screen')
      if (!on && wake) {
        await wake.release()
        wake = null
      }
    } catch {
      wake = null
    }
  }

  async function start() {
    error.value = ''
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      state.value = 'error'
      error.value =
        'Камера работает только по https или на localhost. Откройте учебник с GitHub Pages.'
      return
    }
    state.value = 'loading'
    // На телефоне сразу во весь экран: его ставят в 3 м и смотрят издалека.
    // Вызываем до первого await — браузер разрешает полноэкранный режим только прямо по нажатию
    if (window.matchMedia('(pointer: coarse)').matches) onStart()
    try {
      const [s, l] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing.value, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false
        }),
        loadPose()
      ])
      stream = s
      landmarker = l
      state.value = 'on'
      await nextTick()
      if (!video.value) return
      video.value.srcObject = s
      await video.value.play()
      lastVideoTime = -1
      finder.reset()
      tracker.reset()
      raf = requestAnimationFrame(loop)
      void keepAwake(true)
    } catch (e) {
      stopStream()
      state.value = 'error'
      const name = (e as DOMException)?.name
      error.value =
        name === 'NotAllowedError'
          ? 'Доступ к камере запрещён. Разрешите его в настройках браузера для этого сайта.'
          : name === 'NotFoundError' || name === 'OverconstrainedError'
            ? 'Камера не найдена.'
            : `Не удалось запустить проверку: ${(e as Error)?.message ?? e}. Если вы без сети, откройте эту страницу один раз с интернетом — модель сохранится.`
    }
  }

  function stopStream() {
    cancelAnimationFrame(raf)
    void keepAwake(false)
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
  }
  async function flip() {
    facing.value = facing.value === 'user' ? 'environment' : 'user'
    if (state.value === 'on') {
      stopStream()
      await start()
    }
  }
  function loop() {
    raf = requestAnimationFrame(loop)
    const v = video.value
    const c = canvas.value
    if (!v || !c || !landmarker || v.readyState < 2 || v.currentTime === lastVideoTime) return
    lastVideoTime = v.currentTime
    const now = performance.now()
    const res = landmarker.detectForVideo(v, now)
    if (c.width !== v.videoWidth) c.width = v.videoWidth
    if (c.height !== v.videoHeight) c.height = v.videoHeight
    const ctx = c.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, c.width, c.height)
    const img = res.landmarks[0] as Lm[] | undefined
    const world = res.worldLandmarks[0] as Lm[] | undefined
    if (!img || !world) {
      live.value = null
      liveMetrics.value = null
      liveBlade.value = null
      stance.value = null
      liveGuard.value = null
      onLost()
      return
    }
    const frame: PoseFrame = { t: now / 1000, img, world, aspect: v.videoWidth / v.videoHeight }
    const m = frameMetrics(frame)
    const gray = grabGray(v, v.videoWidth, v.videoHeight)
    const blade = gray && finder.find(gray, img)
    const strikes = tracker.push(frame, blade)
    live.value = frame
    liveBlade.value = blade
    liveMetrics.value = m
    drawSkeleton(ctx, img, world, {
      mirror: mirror.value,
      // Лицом к камере углы в локтях не видны — не показываем выдуманные
      angles: m?.side ? { l: m.elbowL, r: m.elbowR } : null,
      blade
    })

    // Стойку называем, только когда она продержалась, — чтобы подпись не мигала
    stance.value = tracker.stance
    const guard = tracker.stance?.best ?? null
    if (!guard || guard !== seenGuard) guardSince = now
    seenGuard = guard
    liveGuard.value = guard && now - guardSince >= 200 ? guard : null

    onFrame(frame, blade, strikes, now)
  }

  onBeforeUnmount(stopStream)

  return {
    state,
    error,
    facing,
    mirror,
    video,
    canvas,
    live,
    liveMetrics,
    liveBlade,
    liveGuard,
    stance,
    /** Забыть прошлые движения: новое упражнение не должно засчитать старый удар */
    forgetMoves: () => tracker.skip(),
    fullBody,
    tooSmall,
    start,
    stopStream,
    flip
  }
}
