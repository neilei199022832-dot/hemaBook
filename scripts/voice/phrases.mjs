/**
 * Собирает из кода учебника все фразы, которые он произносит, — список для generate.py.
 * Запуск из корня проекта: node scripts/voice/phrases.mjs <куда.json>
 */
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { STRESS } from './stress.mjs'

const server = await createServer({ server: { middlewareMode: true, watch: null }, appType: 'custom', logLevel: 'error' })
const load = (p) => server.ssrLoadModule(p)
const [V, { OPPONENTS }, { DRILL_ALL, spokenGuard }, { GUARD_INFO, STRIKE_KIND_LABEL }, { PHRASE }] = await Promise.all(
  ['/src/data/voicePhrases.ts', '/src/simulator/opponents.ts', '/src/camera/drill.ts', '/src/camera/classify.ts', '/src/camera/useStrikeRecording.ts'].map(load)
)
const data = await Promise.all(['guards', 'techniques', 'fiore', 'feints', 'footwork'].map((f) => load(`/src/data/${f}.ts`)))
const terms = data.flatMap((m) => Object.values(m)).filter(Array.isArray).flat().filter((t) => t?.name?.original)

const NUM = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать', 'двадцать']

/** Для синтеза: {Oberhau} → запись с ударением, цифры → слова */
const missing = new Set()
const spell = (s) =>
  s.replace(/\{([^}]+)\}/g, (_, n) => (STRESS[n] ? `{${STRESS[n]}}` : (missing.add(n), n))).replace(/\d+/g, (n) => NUM[+n] ?? n)

const out = {}
const add = (who, key, text) => ((out[who] ??= {})[key] ??= spell(/[.!?…:]$/.test(text) ? text : `${text}.`))

for (const o of OPPONENTS) for (const l of Object.values(o.lines).flat()) add(o.id, V.wholeKey(V.spokenLine(l)), V.spokenLine(l))

const say = (phrase) => V.phraseParts(phrase).forEach((p) => add('trainer', V.wholeKey(p), p))
for (const t of terms) for (const original of [false, true]) for (const mode of ['call', 'react']) say(V.trainerCall(t, mode, original))
for (let i = 2; i <= 10; i++) say(V.spokenRound(i))
;[V.VOICE_SAMPLE, 'Отдых', 'Тренировка окончена', 'Верно', 'Дальше', 'Хорошо', 'Удар не найден', 'Не дождался стойки', 'Не увидел удара', 'Не увидел укола'].forEach(say)
DRILL_ALL.forEach((d) => say(d.say))
for (const g of Object.keys(GUARD_INFO)) say(`Это ${spokenGuard(g)}. Нужен ${spokenGuard(g)}`)
for (const k of Object.values(STRIKE_KIND_LABEL)) say(`Это ${k}. Нужен ${k}`)
Object.values(PHRASE).flatMap((p) => Object.values(p)).forEach(say)
for (const [n, of] of [[5, 'пяти'], [10, 'десяти'], [20, 'двадцати']]) for (let i = 0; i <= n; i++) say(`${i} из ${of}`)

await server.close()
if (missing.size) throw new Error(`Нет ударения в stress.mjs: ${[...missing].join(', ')}`)
writeFileSync(process.argv[2], JSON.stringify(out, null, 1))
console.log(Object.entries(out).map(([k, v]) => `${k}: ${Object.keys(v).length}`).join(', '))
process.exit(0)
