import type { HitZone, Pose } from '../fencing/types'

/**
 * Роли в поединке: A — тот, кто начинает (берёт инициативу), B — отвечающий.
 * Какая роль у красного (вас), решается при старте — граф от этого не зависит.
 */
export type Role = 'A' | 'B'

export type Rating = 'best' | 'good' | 'risky' | 'bad'

/** Кадр анимации в терминах ролей. В подписях {A} и {B} заменяются на «красный»/«синий» */
export interface RoleFrame {
  /** Не задано — боец остаётся в текущей позе */
  A?: Pose
  B?: Pose
  caption: string
  dur?: number
  hold?: number
  hit?: Role | 'both'
  /** Куда приходит удар; без указания — в голову */
  zone?: HitZone
  bind?: boolean
}

export interface FightOption {
  /** Ход сделан за вас: время на решение вышло */
  late?: boolean
  id: string
  label: string
  /** id термина учебника — для ссылки «подробнее» */
  technique?: string
  rating: Rating
  /** Почему это хорошо или плохо именно в этой ситуации */
  why: string
  frames: RoleFrame[]
  next: StateId
  /** После хода инициатива переходит к другому бойцу (смена стойки) */
  swapRoles?: boolean
  /**
   * Удар не из своей стойки: сначала пришлось в неё перейти. Здесь поза этой подготовки —
   * противник может ударить на неё (Nachreisen)
   */
  prep?: Pose
  /** Подготовка — подъём меча (замах): на неё бьют Nachreisen */
  prepUp?: boolean
}

export type StateId =
  | 'start'
  | 'oberhauIncoming'
  | 'thrustIncoming'
  | 'unterhauIncoming'
  | 'windup'
  | 'bind'
  | 'bindStrong'
  | 'stalemate'
  | 'winding'
  | 'windingBack'
  | 'blocked'
  | 'broken'
  | 'windmill'
  | 'hitA'
  | 'hitB'
  | 'double'

export interface FightState {
  id: StateId
  /** Чей ход */
  actor?: Role
  title: string
  /** Описание ситуации для того, кто ходит */
  text: string
  options: FightOption[]
  /** Конец поединка: кто попал */
  end?: Role | 'both'
}
