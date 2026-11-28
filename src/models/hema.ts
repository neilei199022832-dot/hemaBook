/** Фехтовальная традиция / источник интерпретации */
export type Tradition = 'lichtenauer' | 'meyer' | 'fiore'

/** Высота стойки или удара */
export type Height = 'high' | 'middle' | 'low'

/** Категории технических действий */
export type TechniqueKind =
  | 'strike' // удар (Hau)
  | 'masterStrike' // мастерский удар (Meisterhau)
  | 'thrust' // укол (Stich)
  | 'cut' // режущее действие (Schnitt)
  | 'defense' // защитное действие (Versetzen, Absetzen...)
  | 'bind' // действие в связке (Winden, Duplieren...)
  | 'footwork' // работа ног и уходы
  | 'wrestling' // борьба у меча (Ringen am Schwert)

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
}

export interface Guard extends HemaEntity {
  height: Height
  /** Основная (одна из четырёх) или дополнительная стойка */
  primary: boolean
  /** id техник, которые естественно выполнять из этой стойки */
  techniques: string[]
  /** id мастерских ударов/техник, которые «ломают» стойку */
  brokenBy: string[]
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
