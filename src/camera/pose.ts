import type { PoseLandmarker } from '@mediapipe/tasks-vision'

/**
 * MediaPipe Pose Landmarker. Библиотека и модель лежат в самом учебнике
 * (папки mediapipe/wasm и models), поэтому после первого запуска работают без сети.
 */
const BASE = import.meta.env.BASE_URL
export const MODEL_URL = `${BASE}models/pose_landmarker_full.task`

let loading: Promise<PoseLandmarker> | null = null

export function loadPose(): Promise<PoseLandmarker> {
  loading ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
    const fileset = await FilesetResolver.forVisionTasks(`${BASE}mediapipe/wasm`)
    const create = (delegate: 'GPU' | 'CPU') =>
      PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      })
    try {
      return await create('GPU')
    } catch {
      // Видеокарта недоступна — медленнее, но работает
      return await create('CPU')
    }
  })()
  loading.catch(() => (loading = null))
  return loading
}
