/**
 * Система координат фехтовальщика (метры):
 *  x — вперёд, к противнику
 *  y — вверх
 *  z — вправо от фехтовальщика (у ученика правая сторона обращена к зрителю)
 */
export type Vec3 = [number, number, number]
export type Vec2 = [number, number]

/** Поза фехтовальщика. Руки, ноги и корпус достраиваются инверсной кинематикой. */
export interface Pose {
  /** Центр таза */
  pelvis: Vec3
  /** Поворот корпуса вокруг вертикали, градусы (+ — грудь разворачивается вправо) */
  torsoYaw: number
  /** Наклон корпуса вперёд, градусы */
  lean: number
  /** Положение перекрестья (гарды) */
  hilt: Vec3
  /** Угол клинка над горизонтом, градусы: 0 — вперёд, 90 — вверх, >90 — назад за голову */
  pitch: number
  /** Азимут клинка, градусы: 0 — к противнику, + — вправо, − — влево */
  yaw: number
  /** Поворот гарды вокруг клинка (90 — клинок «плашмя» в плоскости удара, для горизонтальных ударов) */
  roll?: number
  /** Левая и правая стопы: [x, z] */
  lf: Vec2
  rf: Vec2
  /** Скрещённые руки (Krumphau, Schielhau): левая рука ведёт снаружи */
  crossed?: boolean
  /** Полумеч: 0 — левая кисть у навершия, 1 — держит клинок посередине */
  half?: number
}

/** Суставы, на которые приходится вредная нагрузка (демонстрация ошибок) */
export type Joint = 'wristL' | 'wristR' | 'elbowL' | 'elbowR' | 'shoulderL' | 'shoulderR' | 'lowBack' | 'kneeL' | 'kneeR'

/** Ошибки, которые можно показать на анимации */
export type MistakeKind =
  | 'noStep'
  | 'brokenWrist'
  | 'leanNoStep'
  | 'waistBend'
  | 'straightArms'
  | 'swordBehind'
  | 'armsHanging'
  | 'leanBack'
  | 'shoulderMill'
  | 'bentArms'

/** Куда приходит удар: голова и шея, руки или корпус с плечами */
export type HitZone = 'head' | 'arms' | 'body'

/** Дополнительные слои отрисовки */
export interface RenderOpts {
  /** Волна кинетической цепи */
  chain?: boolean
  /** Длинные следы острия и рукояти бойца */
  paths?: boolean
}

export interface Frame {
  me: Pose
  opp?: Pose
  /** Время перехода в этот кадр из предыдущего, секунды */
  dur?: number
  /** Сколько держать кадр, секунды */
  hold?: number
  /** Подпись шага */
  caption?: string
  /** Вспышка попадания на острие: чьё оружие попало (both — обоюдное) */
  hit?: 'me' | 'opp' | 'both'
  /** Цель попадания (по умолчанию — голова): движок подводит бойца так, чтобы клинок её коснулся */
  zone?: HitZone
  /** Подсветить место связки клинков */
  bind?: boolean
  /** Перегруженные суставы бойца в этом кадре */
  strain?: Joint[]
  /** Не вытягивать руки в этом кадре (показ ошибки «согнутые локти») */
  noReach?: boolean
  /** На сколько корпус отодвинут назад ради вытянутых рук, метры (заполняет layout.ts) */
  reach?: number
}

export interface Scene {
  frames: Frame[]
  /** Кадр, который показывается без наведения */
  poster?: number
  /** Расстояние между фехтовальщиками (точки отсчёта), метры */
  distance?: number
  /** Цикл без паузы и возврата: последний кадр сразу переходит в первый */
  seamless?: boolean
  /** Не менять дистанцию и положение бойцов: сцена продолжает другую (ходы эмулятора) */
  fixed?: boolean
  /** Шаги уже расставлены (см. layout.ts) */
  laidOut?: boolean
}

/** Цветовые роли — компонент подставляет конкретные цвета */
export type Paint =
  | 'meCloth'
  | 'meClothFar'
  | 'oppCloth'
  | 'oppClothFar'
  | 'steel'
  | 'steelFar'
  | 'steelDark'
  | 'blade'
  | 'fuller'
  | 'hilt'
  | 'grip'
  | 'outline'
  | 'shadow'
  | 'ground'
  | 'trail'
  | 'trailOpp'
  | 'hit'
  | 'bind'
  | 'chain'
  | 'strain'
  | 'trailHilt'

interface Base {
  depth: number
  opacity?: number
}

export type Drawable =
  | (Base & { kind: 'line'; pts: Vec2[]; width: number; paint: Paint; outline?: number })
  | (Base & { kind: 'poly'; pts: Vec2[]; paint: Paint; stroke?: number })
  | (Base & { kind: 'polyline'; pts: Vec2[]; width: number; paint: Paint })
  | (Base & { kind: 'circle'; c: Vec2; r: number; paint: Paint; ring?: boolean; stroke?: number })
  | (Base & { kind: 'ellipse'; c: Vec2; rx: number; ry: number; paint: Paint })

/** Отметка шага на шкале повтора серии или боя */
export interface ReplayMark {
  /** Индекс кадра, с которого начинается шаг */
  frame: number
  label: string
  side: 'red' | 'blue'
  /** Короткая пометка справа: оценка, «реакция противника» */
  note?: string
}
