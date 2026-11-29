import type { Height, TechniqueKind, Tradition } from '@/models/hema'

export const kindLabels: Record<TechniqueKind, string> = {
  masterStrike: 'Мастерские удары',
  feint: 'Финты',
  strike: 'Удары',
  thrust: 'Уколы',
  cut: 'Срезы',
  defense: 'Защиты',
  bind: 'Работа в связке',
  footwork: 'Работа ног',
  wrestling: 'Борьба у меча'
}

/** Порядок разделов в учебнике */
export const kindOrder: TechniqueKind[] = [
  'strike',
  'masterStrike',
  'feint',
  'thrust',
  'cut',
  'defense',
  'bind',
  'footwork',
  'wrestling'
]

export const heightLabels: Record<Height, string> = {
  high: 'Верхняя',
  middle: 'Средняя',
  low: 'Нижняя'
}

export const traditionLabels: Record<Tradition, string> = {
  lichtenauer: 'Лихтенауэр',
  meyer: 'Мейер',
  fiore: 'Фиоре'
}
