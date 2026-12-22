import { isGuard, type HemaTerm } from '@/models/hema'
import { PRONUNCIATION } from '@/data/pronunciation'

/** Фразы озвучки, общие для интерфейса и для записи голосов (scripts/voice) */

/** Реплика мастера: немецкие слова помечаем для словаря произношения */
export const spokenLine = (line: string) => line.replace(/Vor|Indes|Fühlen/g, '{$&}')

/** Что произносит тренажёр, называя приём */
export function trainerCall(t: HemaTerm, mode: 'call' | 'react', original: boolean) {
  const name = original && PRONUNCIATION[t.name.original] ? `{${t.name.original}}` : t.name.ru
  if (mode === 'react') return `Противник: ${name}`
  // «Стойка гнева», «Боковая стойка» и Posta у Фиоре уже говорят, что это стойка
  return isGuard(t) && !/стойка|^\{posta/i.test(name) ? `Стойка ${name}` : name
}

const ORDINAL = ['Первый', 'Второй', 'Третий', 'Четвёртый', 'Пятый', 'Шестой', 'Седьмой', 'Восьмой', 'Девятый', 'Десятый']
/** «Второй раунд»: порядковое числительное синтез сам из цифры не сделает */
export const spokenRound = (n: number) => (ORDINAL[n - 1] ? `${ORDINAL[n - 1]} раунд` : `Раунд ${n}`)

export const VOICE_SAMPLE = 'Приготовьтесь! Стойка {Vom Tag}. Противник: {Oberhau}.'

const norm = (s: string) => s.trim().replace(/[.!?…:]+$/, '').toLowerCase()

/** Ключи записей для фразы: целиком, а если такой записи нет — по предложениям */
export const wholeKey = norm
export const partKeys = (phrase: string) =>
  (phrase.match(/[^.!?…:]+[.!?…:]*/g) ?? []).map(norm).filter(Boolean)
export const phraseParts = (phrase: string) =>
  (phrase.match(/[^.!?…:]+[.!?…:]*/g) ?? []).map((s) => s.trim()).filter(Boolean)
