import type { MistakeKind } from '@/fencing/types'

/** Фехтовальная традиция / источник интерпретации */
export type Tradition = 'lichtenauer' | 'meyer' | 'fiore'

/** Высота стойки или удара */
export type Height = 'high' | 'middle' | 'low'

/** Категории технических действий */
export type TechniqueKind =
  | 'strike' // удар (Hau)
  | 'masterStrike' // мастерский удар (Meisterhau)
  | 'feint' // финт (Fehler)
  | 'thrust' // укол (Stich)
  | 'cut' // режущее действие (Schnitt)
  | 'defense' // защитное действие (Versetzen, Absetzen...)
  | 'bind' // действие в связке (Winden, Duplieren...)
  | 'footwork' // работа ног и уходы
  | 'wrestling' // борьба у меча (Ringen am Schwert)

/** Хваты меча */
export type GripId = 'normal' | 'thumb' | 'pommel' | 'onehand' | 'halfsword' | 'mordschlag'

/** Какой хват используется в приёме; note — уточнение для этого приёма */
export interface GripUse {
  id: GripId
  note?: string
}

export interface LocalizedName {
  /** Оригинальный термин: «Vom Tag», «Zornhau» */
  original: string
  /** Русское название: «С крыши», «Удар гнева» */
  ru: string
  /** Варианты написания в источниках */
  aliases?: string[]
}

export interface SourceRef {
  /** Короткое имя трактата: «Ringeck», «Meyer 1570» */
  treatise: string
  /** Лист/страница, если известно */
  folio?: string
  url?: string
}

/** Ошибка, которую можно показать на анимации */
export interface MistakeDemo {
  kind: MistakeKind
  /** Где видна ошибка: в стойке или в силовом кадре удара (по умолчанию) */
  at?: 'guard' | 'power'
  /** Коротко, для переключателя */
  label: string
  /** Что происходит и почему это вредно */
  explain: string
}

/** Упражнение: отработка техники или физподготовка */
export interface Exercise {
  title: string
  how: string
  kind: 'drill' | 'conditioning'
}

/** Биомеханика приёма — современная интерпретация */
export interface Biomech {
  /** Откуда берётся сила */
  power: string
  /** Что делают запястья и хват */
  wrist: string
  /** Эргономические ошибки */
  errors: string[]
  /** Уточнение для конкретного приёма */
  note?: string
  /** Ошибки с демонстрацией на анимации */
  mistakes: MistakeDemo[]
  /** Упражнения */
  exercises: Exercise[]
}

interface HemaEntity {
  id: string
  name: LocalizedName
  tradition: Tradition[]
  /** Короткое описание для карточки, 1–2 предложения */
  summary: string
  /** Подробное описание (абзацы) */
  description: string[]
  /** Ключевые моменты исполнения */
  keyPoints?: string[]
  /** Типичные ошибки */
  mistakes?: string[]
  sources: SourceRef[]
  image?: string
  /** Хваты: первый — основной, остальные — допустимые варианты */
  grips?: GripUse[]
  biomech?: Biomech
}

export interface Guard extends HemaEntity {
  height: Height
  /** Основная (одна из четырёх) или дополнительная стойка */
  primary: boolean
  /** id техник, которые естественно выполнять из этой стойки */
  techniques: string[]
  /** id мастерских ударов/техник, которые «ломают» стойку */
  brokenBy: string[]
  /** Что говорит трактат, если приём против стойки в нём прямо не назван */
  brokenNote?: string
}

export interface Technique extends HemaEntity {
  kind: TechniqueKind
  height?: Height
  /** id стоек, из которых выполняется */
  fromGuards: string[]
  /** id стоек, в которые приходит */
  toGuards?: string[]
  /** id техник/стоек, против которых работает */
  counters: string[]
  /** Связанные техники для перехода по учебнику */
  related?: string[]
}

export type HemaTerm = Guard | Technique

export const isGuard = (term: HemaTerm): term is Guard => 'brokenBy' in term
