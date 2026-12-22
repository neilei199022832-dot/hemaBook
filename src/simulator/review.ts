import type { Move, Side } from '@/stores/simulator'
import type { GuardName } from '@/fencing/poses'

/** Ошибка в бою: какой приём стоило выбрать и против чего */
export interface Missed {
  /** id приёма в учебнике */
  id: string
  /** Стойка соперника, если на дистанции против неё был верный ответ */
  versus?: GuardName
}

/**
 * Чему научил бой: какие приёмы вы применили верно и какие упустили.
 * Если вышло время, это не незнание: такой ход в счёт не идёт.
 */
export function reviewOf(history: Move[], side: Side): { missed: Missed[]; shown: string[]; errors: number; moves: number } {
  const mine = history.filter((m) => m.side === side)
  const missed: Missed[] = []
  const shown = new Set<string>()
  let errors = 0
  for (const m of mine) {
    if (m.option.late) continue
    const { rating } = m.option
    if (rating === 'best' || rating === 'good') {
      // Рискованный ход, даже лучший из возможных, умения не доказывает
      if (m.option.technique && m.best.some((b) => b.id === m.option.id)) shown.add(m.option.technique)
      continue
    }
    // Лучше ничего и не было — не ошибка
    if (m.best.some((b) => b.rating === rating)) continue
    errors++
    const better = m.best.find((b) => b.technique && b.technique !== m.option.technique)
    const id = better?.technique
    // «Против Ochs» — только если приём и правда отвечает на стойку, а не просто лучший из оставшихся
    const versus = m.state === 'start' && better?.rating === 'best' ? m.versus : undefined
    if (id && !missed.some((x) => x.id === id)) missed.push({ id, versus })
  }
  // Один раз угадал, другой раз ошибся — приём всё равно нужно повторить
  for (const m of missed) shown.delete(m.id)
  return { missed, shown: [...shown], errors, moves: mine.length }
}
