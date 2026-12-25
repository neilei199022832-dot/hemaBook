import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useStorage } from '@vueuse/core'
import type { Frame, Pose, ReplayMark, Scene } from '@/fencing/types'
import { inGuard, type GuardName } from '@/fencing/poses'
import {
  FIGHT,
  RATING_LABEL,
  RATING_SCORE,
  SIM_GUARDS,
  STEP_BACK,
  approachOption,
  answerOptions,
  guardChangeOption,
  intoPrepOption,
  startOptions,
  stepBackOption,
  waitOption
} from '@/simulator/graph'
import type { FightOption, Rating, Role, StateId } from '@/simulator/types'
  import { characterOf, likesWaiting, pickWeighted, tagsOf, weightFor, type CharacterId } from '@/simulator/characters'

export type Side = 'red' | 'blue'

export interface Move {
  state: StateId
  side: Side
  option: FightOption
  best: FightOption[]
  /** Стойка соперника перед этим ходом */
  versus: GuardName
  /** Кадры анимации этого хода (для повтора боя) */
  frames: Frame[]
}

const SIDE_NAME: Record<Side, string> = { red: 'красный', blue: 'синий' }
const DISTANCE = 2.3

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** Сдвиг позы вперёд (+) или назад (−) по оси к противнику: так боец стоит ближе или дальше */
const shift = (p: Pose, dx: number): Pose =>
  dx
    ? {
        ...p,
        pelvis: [p.pelvis[0] + dx, p.pelvis[1], p.pelvis[2]],
        hilt: [p.hilt[0] + dx, p.hilt[1], p.hilt[2]],
        lf: [p.lf[0] + dx, p.lf[1]],
        rf: [p.rf[0] + dx, p.rf[1]]
      }
    : p

/** Ситуации, где отвечают на удар: на них можно ударить в подготовку, если удар шёл не из своей стойки */
// Мельница играется целиком, и к ответу подготовка уже позади — на неё удара нет
const INCOMING: StateId[] = ['oberhauIncoming', 'thrustIncoming', 'unterhauIncoming', 'broken']

/** Пассивные ходы: если ИИ делает их подряд, он заметно чаще переходит к действию */
const PASSIVE = new Set(['stepBack', 'wait', 'retreat', 'hesitate'])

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
  /** Бой начат кнопкой или первым ходом: до этого противник не ходит, а стойки и очерёдность можно менять */
  const begun = ref(false)
  /** Насколько каждый боец отошёл назад (−) или подошёл (+) от своего места, м */
  const offsets = ref<Record<Side, number>>({ red: 0, blue: 0 })
  /** Вне дистанции удара: кто-то отошёл, и до меры нужно сблизиться */
  const far = computed(() => offsets.value.red + offsets.value.blue < -0.25)
  /**
   * Удар не из своей стойки играется только до кадра подготовки: противник отвечает, пока меч переходит.
   * Здесь поза самого удара — её берёт ответ, если в нём поза атакующего не задана
   */
  let pendingStrike: Pose | null = null
  /** Через сколько миллисекунд ИИ делает свой ход (в режиме реакции зависит от противника) */
  const aiDelay = shallowRef<(state: StateId) => number>(() => 700)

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

  /** Варианты для текущего хода: на дистанции зависят от стоек и от того, в мере ли бойцы */
  /** Варианты на дистанции для бойца a против b */
  function startList(a: Side, b: Side): FightOption[] {
    if (far.value) {
      const gap = -(offsets.value.red + offsets.value.blue)
      return [approachOption(guards.value[a], gap), waitOption(guards.value[a], 0)]
    }
    return [...startOptions(guards.value[a], guards.value[b]), stepBackOption(guards.value[a], 0)]
  }
  const guardList = (side: Side) =>
    SIM_GUARDS.filter((g) => g.key !== guards.value[side]).map((g) => guardChangeOption(guards.value[side], g.key, g.term))

  const options = computed<FightOption[]>(() => {
    if (stateId.value === 'start') return startList(sideOf('A'), sideOf('B'))
    // Удар шёл не из своей стойки — можно ударить на подготовку
    const prep = lastMove.value?.option.prep
    const answers = answerOptions(stateId.value, guards.value[sideOf('B')])
    if (prep && INCOMING.includes(stateId.value)) return [intoPrepOption(prep, !!lastMove.value?.option.prepUp), ...answers]
    return answers
  })

  /** Заголовок и описание ситуации: вне дистанции — своя */
  const situation = computed(() =>
    stateId.value === 'start' && far.value
      ? {
          title: 'Вне дистанции',
          text: 'Бойцы разошлись: отсюда удар не достанет. Чтобы атаковать, нужно сблизиться, а можно сменить стойку или ждать.'
        }
      : { title: state.value.title, text: state.value.text }
  )

  /** Смена стойки доступна на дистанции */
  const guardChanges = computed<FightOption[]>(() => {
    if (stateId.value !== 'start' || !actorSide.value) return []
    return guardList(actorSide.value)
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
  const guardPose = (side: Side) => shift(inGuard(guards.value[side]), offsets.value[side])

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
  function buildFrames(option: FightOption, full = false) {
    const frames: Frame[] = [toFrame(poses.value.A, poses.value.B, { hold: 0.1 })]
    let A = poses.value.A
    let B = poses.value.B
    const red = roleOf('red')
    // Позы графа — от места бойца; сдвигаем на то, насколько он отошёл или подошёл
    const dA = offsets.value[sideOf('A')]
    const dB = offsets.value[sideOf('B')]
    // После остановленной подготовки удар атакующего доигрывается в ответе (кроме удара на подготовку)
    const strike = option.id === 'intoPrep' ? null : pendingStrike
    // Удар из чужой стойки: в этом ходу только подготовка, сам удар — в ответе противника
    const frames0 = cutsAtPrep(option) && !full ? option.frames.slice(0, 1) : option.frames
    for (const [i, f] of frames0.entries()) {
      A = f.A ? shift(f.A, dA) : i === 0 && strike ? shift(strike, dA) : A
      B = f.B ? shift(f.B, dB) : B
      const hit = f.hit === 'both' ? 'both' : f.hit ? (f.hit === red ? 'me' : 'opp') : undefined
      frames.push(toFrame(A, B, { caption: fill(f.caption), dur: f.dur, hold: f.hold, bind: f.bind, zone: f.zone, hit }))
    }
    return { frames, A, B }
  }

  /** Ход останавливается на подготовке: одиночный удар. Мельница — серия, её играем целиком */
  const cutsAtPrep = (o: FightOption) => !!o.prep && o.id !== 'muehle'

  /** Поза удара, на котором остановился ход подготовки (последняя заданная поза атакующего) */
  const strikeOf = (o: FightOption) => [...o.frames].reverse().find((f) => f.A)?.A ?? null

  /** Сцена для предпросмотра варианта — ничего не меняет в состоянии боя */
  function previewScene(option: FightOption): Scene {
    const { frames } = buildFrames(option, true)
    return { distance: DISTANCE, fixed: true, poster: frames.length - 1, frames }
  }

  // Actions
  let pending: ReturnType<typeof setTimeout> | undefined

  /** Ход за того, чья очередь. Можно передать готовый вариант (например, промедление по таймеру) */
  function choose(optionId: string | FightOption) {
    const st = state.value
    if (!st.actor || animating.value || isOver.value) return
    const all = [...options.value, ...guardChanges.value]
    const option = typeof optionId === 'string' ? all.find((o) => o.id === optionId) : optionId
    if (!option) return
    clearTimeout(pending)
    begun.value = true

    const built = buildFrames(option)
    pendingStrike = cutsAtPrep(option) ? strikeOf(option) : null
    const frames = built.frames
    let A = built.A
    let B = built.B
    const actor = sideOf(st.actor)
    // Лучшие варианты считаем до смены стойки — от неё зависят варианты
    const top = Math.max(...options.value.map((o) => RATING_SCORE[o.rating]))
    const best = options.value.filter((o) => RATING_SCORE[o.rating] === top)
    const versus = guards.value[actor === 'red' ? 'blue' : 'red']

    if (option.id.startsWith('guard-')) {
      guards.value = { ...guards.value, [actor]: option.id.slice(6) as GuardName }
    }
    // Передвижение: запоминаем, где теперь стоит боец
    if (option.id === 'stepBack' || option.id === 'approach') {
      const dx = option.id === 'stepBack' ? -STEP_BACK : -(offsets.value.red + offsets.value.blue)
      offsets.value = { ...offsets.value, [actor]: offsets.value[actor] + dx }
    }

    // Возврат на дистанцию после схватки: оба снова на своих местах и в своих стойках
    if (option.next === 'start' && !option.swapRoles) {
      offsets.value = { red: 0, blue: 0 }
      A = guardPose(sideOf('A'))
      B = guardPose(sideOf('B'))
      frames.push(toFrame(A, B, { caption: 'Бойцы снова на дистанции', dur: 0.6, hold: 0.3 }))
    }

    history.value.push({ state: st.id, side: actor, option, best, versus, frames })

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
    if (animating.value || actorSide.value !== 'blue' || !begun.value) return
    const c = characterOf(blueCharacter.value)
    const opts = [...options.value]
    if (!opts.length) return
    // Ждущим характерам на дистанции добавляем один вариант смены стойки — «выжидание»,
    // причём в стойку своего типа: защитник не уходит в атакующую Vom Tag
    if (likesWaiting(c)) {
      const waits = guardChanges.value.filter(
        (o) => o.rating !== 'bad' && (!c.guards || c.guards.includes(o.id.slice(6) as GuardName))
      )
      const w = waits[Math.floor(Math.random() * waits.length)]
      if (w) opts.push(w)
    }
    const score = (r: Rating) => RATING_SCORE[r]
    const top = Math.max(...options.value.map((o) => score(o.rating)))
    // Против зацикливания: недавние ходы ИИ и серия пассивных ходов теряют вес
    const mine = history.value.filter((m) => m.side === 'blue').slice(-4)
    let passive = 0
    for (let i = mine.length - 1; i >= 0 && isPassive(mine[i].option); i--) passive++
    const weight = (x: FightOption) => {
      let w = weightFor(c, x, top, score)
      const repeats = mine.filter((m) => m.option.id === x.id).length
      w *= Math.pow(0.35, repeats)
      // Чем дольше он выжидает, тем меньше хочет ждать дальше: 2 пассивных хода подряд — ×0.15, 3 — ×0.02…
      if (passive >= 2 && isPassive(x)) w *= Math.pow(0.15, passive - 1)
      return w
    }
    const o = pickWeighted(opts, weight)
    if (o) choose(o)
  }

  const isPassive = (o: FightOption) => PASSIVE.has(o.id) || o.id.startsWith('guard-') || tagsOf(o).includes('wait')

  /**
   * Режим реакции: красный действует, не дожидаясь хода синего. На дистанции он перехватывает
   * инициативу — роли меняются, и ход сразу его
   */
  const canPreempt = computed(
    () => begun.value && !animating.value && !isOver.value && stateId.value === 'start' && actorSide.value === 'blue'
  )
  /** Что красный может сделать, перехватив инициативу */
  const preemptOptions = computed<FightOption[]>(() =>
    canPreempt.value ? [...startList('red', 'blue'), ...guardList('red')] : []
  )
  function preempt() {
    if (!canPreempt.value) return
    clearTimeout(pending)
    redIsA.value = !redIsA.value
    poses.value = { A: poses.value.B, B: poses.value.A }
  }

  /**
   * Время на ход вышло. На дистанции инициатива уходит к противнику; под ударом —
   * самое пассивное действие («ничего не делать» или худший вариант)
   */
  function timeout() {
    if (actorSide.value !== 'red' || animating.value || isOver.value) return
    if (stateId.value === 'start') {
      return choose({
        id: 'hesitate',
        late: true,
        label: 'Промедление',
        rating: 'bad',
        why: 'Пока вы раздумывали, противник забрал инициативу: теперь ход его.',
        next: 'start',
        swapRoles: true,
        frames: [{ caption: '{A} медлит — ход переходит противнику', dur: 0.5, hold: 0.3 }]
      })
    }
    const opts = options.value
    const worst = opts.find((o) => o.id === 'nothing') ?? [...opts].sort((a, b) => RATING_SCORE[a.rating] - RATING_SCORE[b.rating])[0]
    if (worst) choose({ ...worst, late: true, label: `Не успели: ${worst.label}`, why: `Время вышло. ${worst.why}` })
  }

  function begin() {
    begun.value = true
    kick()
  }

  function reset() {
    clearTimeout(pending)
    pendingStrike = null
    stateId.value = 'start'
    guards.value = { ...startGuards.value }
    redIsA.value = redStarts.value
    offsets.value = { red: 0, blue: 0 }
    history.value = []
    animating.value = false
    begun.value = false
    showGuards()
  }

  function swapSides() {
    redStarts.value = !redStarts.value
    reset()
  }

  /** Выбор стойки до начала боя */
  function setGuard(side: Side, g: GuardName) {
    if (begun.value) return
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

  // Синий ходит сам, когда его очередь и анимация доиграла; до начала боя — ждёт
  const kick = () => {
    clearTimeout(pending)
    if (autoBlue.value && begun.value && actorSide.value === 'blue' && !animating.value && !isOver.value)
      pending = setTimeout(autoPick, aiDelay.value(stateId.value))
  }
  watch([autoBlue, actorSide, animating, begun, redIsA], kick)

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
    situation,
    started,
    begun,
    far,
    aiDelay,
    canPreempt,
    preemptOptions,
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
    preempt,
    timeout,
    begin,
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
