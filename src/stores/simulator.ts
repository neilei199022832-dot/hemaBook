import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useStorage } from '@vueuse/core'
import type { Frame, Pose, ReplayMark, Scene } from '@/fencing/types'
import { inGuard, type GuardName } from '@/fencing/poses'
import { FIGHT, RATING_LABEL, RATING_SCORE, SIM_GUARDS, guardChangeOption, startOptions } from '@/simulator/graph'
import type { FightOption, Rating, Role, StateId } from '@/simulator/types'
import { characterOf, likesWaiting, pickWeighted, weightFor, type CharacterId } from '@/simulator/characters'

export type Side = 'red' | 'blue'

export interface Move {
  state: StateId
  side: Side
  option: FightOption
  best: FightOption[]
  /** Кадры анимации этого хода (для повтора боя) */
  frames: Frame[]
}

const SIDE_NAME: Record<Side, string> = { red: 'красный', blue: 'синий' }
const DISTANCE = 2.3

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/**
 * Логика поединка. Один и тот же код у эмулятора и у боя с противником (урок дня, страница противников):
 * у каждого свой экземпляр и свои настройки в localStorage (префикс ключей).
 */
function fightSetup(prefix: string, defaults: { hints: boolean; auto: boolean }) {
  // Settings
  const redStarts = useStorage(`${prefix}-red-starts`, true)
  const showHints = useStorage(`${prefix}-hints`, defaults.hints)
  const autoBlue = useStorage(`${prefix}-auto-blue`, defaults.auto)
  /** Характер синего, когда он ходит сам */
  const blueCharacter = useStorage<CharacterId>(`${prefix}-blue-character`, 'random')
  /** Стартовые стойки бойцов */
  const startGuards = useStorage<Record<Side, GuardName>>(`${prefix}-guards`, { red: 'vomTag', blue: 'ochs' })

  // State
  const stateId = ref<StateId>('start')
  /** Текущие стойки (меняются ходом «Перейти в …») */
  const guards = ref<Record<Side, GuardName>>({ ...startGuards.value })
  /** Кто сейчас в роли A (у кого инициатива на дистанции) */
  const redIsA = ref(redStarts.value)
  const poses = shallowRef<Record<Role, Pose>>({ A: inGuard('pflug'), B: inGuard('pflug') })
  const history = ref<Move[]>([])
  const scene = shallowRef<Scene>({ frames: [] })
  const sceneKey = ref(0)
  const animating = ref(false)

  // Roles
  const roleOf = (side: Side): Role => ((side === 'red') === redIsA.value ? 'A' : 'B')
  const sideOf = (role: Role): Side => (roleOf('red') === role ? 'red' : 'blue')
  const nameOf = (role: Role) => SIDE_NAME[sideOf(role)]

  /** Подстановка {A}/{B} → «красный»/«синий» */
  const fill = (text: string) =>
    capitalize(text.replace(/\{A\}/g, nameOf('A')).replace(/\{B\}/g, nameOf('B')))

  // Getters
  const state = computed(() => FIGHT[stateId.value])
  const started = computed(() => history.value.length > 0)
  const actorSide = computed<Side | null>(() => (state.value.actor ? sideOf(state.value.actor) : null))
  const isOver = computed(() => !!state.value.end)
  const winner = computed<Side | 'both' | null>(() => {
    const e = state.value.end
    if (!e) return null
    return e === 'both' ? 'both' : sideOf(e)
  })
  const lastMove = computed<Move | null>(() => history.value[history.value.length - 1] ?? null)

  /** Варианты для текущего хода: на дистанции зависят от стоек */
  const options = computed<FightOption[]>(() =>
    stateId.value === 'start'
      ? startOptions(guards.value[sideOf('A')], guards.value[sideOf('B')])
      : state.value.options
  )

  /** Смена стойки доступна на дистанции */
  const guardChanges = computed<FightOption[]>(() => {
    if (stateId.value !== 'start' || !actorSide.value) return []
    const current = guards.value[actorSide.value]
    return SIM_GUARDS.filter((g) => g.key !== current).map((g) => guardChangeOption(g.key, g.term))
  })

  /** Весь бой одной сценой: ходы подряд, первый кадр каждого следующего хода совпадает с концом предыдущего */
  const fight = computed(() => {
    const frames: Frame[] = []
    const marks: ReplayMark[] = []
    history.value.forEach((move, i) => {
      const part = i === 0 ? move.frames : move.frames.slice(1)
      marks.push({
        frame: i === 0 ? 0 : frames.length,
        label: move.option.label,
        side: move.side,
        note: RATING_LABEL[move.option.rating]
      })
      // Чуть дольше держим конец каждого хода, чтобы успеть рассмотреть
      part.forEach((f, k) =>
        frames.push(k === part.length - 1 ? { ...f, hold: Math.max(f.hold ?? 0.45, 0.6) } : f)
      )
    })
    const scene: Scene = { distance: DISTANCE, fixed: true, poster: 0, frames }
    return { scene, marks }
  })

  const scoreOf = (side: Side) => {
    const moves = history.value.filter((m) => m.side === side)
    if (!moves.length) return null
    const total = moves.reduce((s, m) => s + RATING_SCORE[m.option.rating], 0)
    return Math.round((total / (moves.length * 3)) * 100)
  }

  // Scenes
  const guardPose = (side: Side) => inGuard(guards.value[side])

  const toFrame = (A: Pose, B: Pose, extra: Partial<Frame> = {}): Frame =>
    redIsA.value ? { me: A, opp: B, ...extra } : { me: B, opp: A, ...extra }

  function showGuards() {
    poses.value = { A: guardPose(sideOf('A')), B: guardPose(sideOf('B')) }
    const p = poses.value
    scene.value = {
      distance: DISTANCE,
      fixed: true,
      poster: 0,
      frames: [toFrame(p.A, p.B, { caption: 'Бойцы на дистанции в своих стойках' })]
    }
    sceneKey.value++
  }

  /** Кадры хода из текущих поз; незаданная поза в кадре = текущая */
  function buildFrames(option: FightOption) {
    const frames: Frame[] = [toFrame(poses.value.A, poses.value.B, { hold: 0.1 })]
    let A = poses.value.A
    let B = poses.value.B
    const red = roleOf('red')
    for (const f of option.frames) {
      A = f.A ?? A
      B = f.B ?? B
      const hit = f.hit === 'both' ? 'both' : f.hit ? (f.hit === red ? 'me' : 'opp') : undefined
      frames.push(toFrame(A, B, { caption: fill(f.caption), dur: f.dur, hold: f.hold, bind: f.bind, hit }))
    }
    return { frames, A, B }
  }

  /** Сцена для предпросмотра варианта — ничего не меняет в состоянии боя */
  function previewScene(option: FightOption): Scene {
    const { frames } = buildFrames(option)
    return { distance: DISTANCE, fixed: true, poster: frames.length - 1, frames }
  }

  // Actions
  function choose(optionId: string) {
    const st = state.value
    if (!st.actor || animating.value) return
    const all = [...options.value, ...guardChanges.value]
    const option = all.find((o) => o.id === optionId)
    if (!option) return

    const built = buildFrames(option)
    const frames = built.frames
    let A = built.A
    let B = built.B
    const actor = sideOf(st.actor)
    // Лучшие варианты считаем до смены стойки — от неё зависят варианты
    const top = Math.max(...options.value.map((o) => RATING_SCORE[o.rating]))
    const best = options.value.filter((o) => RATING_SCORE[o.rating] === top)

    if (option.id.startsWith('guard-')) {
      guards.value = { ...guards.value, [actor]: option.id.slice(6) as GuardName }
    }

    // Возврат на дистанцию: оба снова занимают свои стойки
    if (option.next === 'start' && !option.swapRoles) {
      A = guardPose(sideOf('A'))
      B = guardPose(sideOf('B'))
      frames.push(toFrame(A, B, { caption: 'Бойцы снова на дистанции', dur: 0.6, hold: 0.3 }))
    }

    history.value.push({ state: st.id, side: actor, option, best, frames })

    scene.value = { distance: DISTANCE, fixed: true, poster: frames.length - 1, frames }
    sceneKey.value++
    animating.value = true
    poses.value = { A, B }
    stateId.value = option.next

    if (option.swapRoles) {
      redIsA.value = !redIsA.value
      poses.value = { A: B, B: A }
    }
  }

  /** Вызывается, когда анимация хода доиграла */
  function onAnimationEnd() {
    // Если дальше ход синего, его выберет наблюдатель ниже
    animating.value = false
  }

  function autoPick() {
    if (animating.value || actorSide.value !== 'blue') return
    const c = characterOf(blueCharacter.value)
    const opts = [...options.value]
    if (!opts.length) return
    // Ждущим характерам на дистанции добавляем один вариант смены стойки — «выжидание»
    if (likesWaiting(c)) {
      const waits = guardChanges.value.filter((o) => o.rating !== 'bad')
      const w = waits[Math.floor(Math.random() * waits.length)]
      if (w) opts.push(w)
    }
    const score = (r: Rating) => RATING_SCORE[r]
    const top = Math.max(...options.value.map((o) => score(o.rating)))
    const o = pickWeighted(opts, (x) => weightFor(c, x, top, score))
    if (o) choose(o.id)
  }

  function reset() {
    stateId.value = 'start'
    guards.value = { ...startGuards.value }
    redIsA.value = redStarts.value
    history.value = []
    animating.value = false
    showGuards()
    kick()
  }

  function swapSides() {
    redStarts.value = !redStarts.value
    reset()
  }

  /** Выбор стойки до начала боя */
  function setGuard(side: Side, g: GuardName) {
    if (started.value) return
    startGuards.value = { ...startGuards.value, [side]: g }
    guards.value = { ...startGuards.value }
    showGuards()
  }

  /** Новый бой с заданными стойками и характером синего */
  function setup(opts: { guards?: Partial<Record<Side, GuardName>>; character?: CharacterId; redStarts?: boolean }) {
    if (opts.guards) startGuards.value = { ...startGuards.value, ...opts.guards }
    if (opts.character) blueCharacter.value = opts.character
    if (opts.redStarts !== undefined) redStarts.value = opts.redStarts
    autoBlue.value = true
    reset()
  }

  function replay() {
    sceneKey.value++
  }

  // Синий начинает сам, если ход его, а анимации нет (например, синий открывает бой)
  const kick = () => {
    if (autoBlue.value && actorSide.value === 'blue' && !animating.value && !isOver.value) setTimeout(autoPick, 700)
  }
  watch([autoBlue, actorSide, animating], kick)

  showGuards()

  return {
    redStarts,
    showHints,
    autoBlue,
    blueCharacter,
    startGuards,
    guards,
    stateId,
    state,
    started,
    options,
    guardChanges,
    history,
    scene,
    sceneKey,
    animating,
    actorSide,
    isOver,
    winner,
    lastMove,
    fight,
    fill,
    sideOf,
    scoreOf,
    choose,
    previewScene,
    onAnimationEnd,
    reset,
    swapSides,
    setGuard,
    setup,
    replay
  }
}

/** Эмулятор: можно ходить за обоих бойцов */
export const useSimulatorStore = defineStore('simulator', () => fightSetup('sim', { hints: true, auto: false }))

/** Бой с противником-ИИ: синий всегда ходит сам, подсказок по умолчанию нет */
export const useDuelStore = defineStore('duel', () => fightSetup('duel', { hints: false, auto: true }))
