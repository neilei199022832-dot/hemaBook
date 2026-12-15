import type { Component } from 'vue'
import { CircleAlert, CircleCheck, CircleHelp, CircleX } from 'lucide-vue-next'
import type { Check, Status } from './analyze'

/** Цвета и подписи табло поверх видео */
export type Tone = 'red' | 'amber' | 'green' | 'blue'
export const TONE_RGB: Record<Tone, string> = {
  red: '239 68 68',
  amber: '245 158 11',
  green: '16 185 129',
  blue: '56 189 248'
}
export const TONE_TEXT: Record<Status, string> = {
  good: 'text-emerald-400',
  warn: 'text-amber-400',
  bad: 'text-red-400',
  unknown: 'text-slate-400'
}

export interface HudStatus {
  tone: Tone
  text: string
  hint?: string
}

export const STATUS: Record<Status, { icon: Component; cls: string }> = {
  good: { icon: CircleCheck, cls: 'text-emerald-600 dark:text-emerald-400' },
  warn: { icon: CircleAlert, cls: 'text-amber-600 dark:text-amber-400' },
  bad: { icon: CircleX, cls: 'text-red-600 dark:text-red-400' },
  unknown: { icon: CircleHelp, cls: 'text-content-tertiary' }
}

/** Коротко для табло: у локтей — угол ведущей руки */
export function shortValue(c: Check): string {
  if (c.id === 'elbows') {
    const nums = c.value.match(/\d+/g)?.map(Number) ?? []
    return nums.length ? `${Math.max(...nums)}°` : '—'
  }
  if (c.id === 'step') return c.value === 'нет' ? 'нет' : 'есть'
  return c.value
}
