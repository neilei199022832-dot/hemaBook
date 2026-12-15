import { useDark, useStorage } from '@vueuse/core'

export type Palette =
  'slate' | 'zinc' | 'stone' | 'red' | 'amber' | 'emerald' | 'blue' | 'indigo' | 'violet'

export type ThemeLayer = 'content' | 'surface'

export type ThemeStyle = 'kcd' | 'classic'

const CONTENT_PALETTE_KEY = 'theme-content-palette'
const SURFACE_PALETTE_KEY = 'theme-surface-palette'
const STYLE_KEY = 'theme-style'

/** Базовые цвета палитр: content — для текста/рамок, surface — для фона */
const paletteBaseColors: Record<Palette, { content: string; surface: string }> = {
  slate: { content: '#1e293b', surface: '#f0f4f8' },
  zinc: { content: '#3f3f46', surface: '#f4f4f5' },
  stone: { content: '#44403c', surface: '#f5f5f4' },
  red: { content: '#991b1b', surface: '#fef2f2' },
  amber: { content: '#92400e', surface: '#fffbeb' },
  emerald: { content: '#065f46', surface: '#ecfdf5' },
  blue: { content: '#1e40af', surface: '#eff6ff' },
  indigo: { content: '#3730a3', surface: '#eef2ff' },
  violet: { content: '#5b21b6', surface: '#f5f3ff' }
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!result) return { h: 210, s: 50, l: 50 }

  const r = parseInt(result[1], 16) / 255
  const g = parseInt(result[2], 16) / 255
  const b = parseInt(result[3], 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        break
      case g:
        h = ((b - r) / d + 2) / 6
        break
      case b:
        h = ((r - g) / d + 4) / 6
        break
    }
  }

  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

function generatePalette(palette: Palette, dark: boolean, layer: ThemeLayer) {
  const base = paletteBaseColors[palette]
  const { h, s } = hexToHsl(layer === 'content' ? base.content : base.surface)
  const c = (l: number) => `hsl(${h}, ${s}%, ${l}%)`

  if (layer === 'content') {
    return dark
      ? {
          '--content': c(95),
          '--content-secondary': c(80),
          '--content-tertiary': c(60),
          '--content-inverse': c(10),
          '--border': c(28)
        }
      : {
          '--content': c(15),
          '--content-secondary': c(35),
          '--content-tertiary': c(55),
          '--content-inverse': '#ffffff',
          '--border': c(88)
        }
  }

  return dark
    ? {
        '--surface': c(9),
        '--surface-hover': c(16),
        '--surface-active': c(24),
        '--surface-muted': c(14),
        '--surface-solid': c(5),
        '--surface-elevated': c(12)
      }
    : {
        '--surface': c(97),
        '--surface-hover': c(94),
        '--surface-active': c(90),
        '--surface-muted': c(94),
        '--surface-solid': '#ffffff',
        '--surface-elevated': '#ffffff'
      }
}

export const paletteOptions = (Object.keys(paletteBaseColors) as Palette[]).map((key) => ({
  value: key,
  label: key.charAt(0).toUpperCase() + key.slice(1),
  color: paletteBaseColors[key].content
}))

// Одно хранилище на всё приложение: свежий useStorage читает localStorage до того, как туда записалось новое значение
const contentPalette = useStorage<Palette>(CONTENT_PALETTE_KEY, 'slate')
const surfacePalette = useStorage<Palette>(SURFACE_PALETTE_KEY, 'slate')
const themeStyle = useStorage<ThemeStyle>(STYLE_KEY, 'kcd')
// Неизвестное значение (в том числе прежнее «default») — тема по умолчанию
if (themeStyle.value !== 'classic' && themeStyle.value !== 'kcd') themeStyle.value = 'kcd'

export const useContentPalette = () => contentPalette
export const useSurfacePalette = () => surfacePalette
export const useThemeStyle = () => themeStyle

export const styleOptions: { value: ThemeStyle; label: string; hint: string }[] = [
  { value: 'kcd', label: 'Jindřich', hint: 'Страницы старой книги: пергамент, чернила и сургуч' },
  { value: 'classic', label: 'Классика', hint: 'Строгий интерфейс, палитры на выбор' }
]

/** Шрифты KCD-темы с кириллицей; сохраняются сервис-воркером, до этого без сети — Georgia */
const KCD_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Alegreya+SC:wght@500;700;800&family=Alegreya:ital,wght@0,400;0,500;0,700;1,400&display=swap'

function ensureKcdFonts() {
  if (document.getElementById('kcd-fonts')) return
  const link = document.createElement('link')
  link.id = 'kcd-fonts'
  link.rel = 'stylesheet'
  // Без CORS сервис-воркер не увидит ответ и не сохранит шрифты для работы без сети
  link.crossOrigin = 'anonymous'
  link.href = KCD_FONTS_HREF
  document.head.appendChild(link)
}

export const isDark = useDark({
  selector: 'html',
  attribute: 'data-theme',
  valueDark: 'dark',
  valueLight: 'light'
})

function applyPalette(layer: ThemeLayer, palette: Palette, dark: boolean) {
  const root = document.documentElement
  for (const [key, value] of Object.entries(generatePalette(palette, dark, layer))) {
    root.style.setProperty(key, value)
  }
}

function clearPalette() {
  const root = document.documentElement
  for (const layer of ['content', 'surface'] as const) {
    for (const key of Object.keys(generatePalette('slate', false, layer)))
      root.style.removeProperty(key)
  }
}

function applyAll() {
  const style = useThemeStyle().value
  document.documentElement.dataset.style = style
  if (style === 'kcd') {
    // Цвета KCD заданы в index.css; инлайновые цвета палитр их перебили бы
    ensureKcdFonts()
    clearPalette()
  } else {
    applyPalette('content', useContentPalette().value, isDark.value)
    applyPalette('surface', useSurfacePalette().value, isDark.value)
  }
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', style === 'kcd' ? (isDark.value ? '#140e08' : '#3b2714') : '#1c1917')
}

export function setThemeStyle(style: ThemeStyle) {
  useThemeStyle().value = style
  applyAll()
}

export function initThemes() {
  applyAll()
}

// Выбор палитры возвращает классический стиль: в KCD палитры не действуют
export function setContentPalette(palette: Palette) {
  useContentPalette().value = palette
  setThemeStyle('classic')
}

export function setSurfacePalette(palette: Palette) {
  useSurfacePalette().value = palette
  setThemeStyle('classic')
}

export function toggleDarkMode() {
  isDark.value = !isDark.value
  applyAll()
}
