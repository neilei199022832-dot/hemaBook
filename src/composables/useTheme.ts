import { useDark, useStorage } from '@vueuse/core'

export type Palette =
  | 'slate'
  | 'zinc'
  | 'stone'
  | 'red'
  | 'amber'
  | 'emerald'
  | 'blue'
  | 'indigo'
  | 'violet'

export type ThemeLayer = 'content' | 'surface'

const CONTENT_PALETTE_KEY = 'theme-content-palette'
const SURFACE_PALETTE_KEY = 'theme-surface-palette'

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

export const useContentPalette = () => useStorage<Palette>(CONTENT_PALETTE_KEY, 'slate')
export const useSurfacePalette = () => useStorage<Palette>(SURFACE_PALETTE_KEY, 'slate')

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

function applyAll() {
  applyPalette('content', useContentPalette().value, isDark.value)
  applyPalette('surface', useSurfacePalette().value, isDark.value)
}

export function initThemes() {
  applyAll()
}

export function setContentPalette(palette: Palette) {
  useContentPalette().value = palette
  applyPalette('content', palette, isDark.value)
}

export function setSurfacePalette(palette: Palette) {
  useSurfacePalette().value = palette
  applyPalette('surface', palette, isDark.value)
}

export function toggleDarkMode() {
  isDark.value = !isDark.value
  applyAll()
}
