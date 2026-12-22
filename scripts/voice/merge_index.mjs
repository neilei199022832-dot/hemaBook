/** Вносит новые записи из index/<кто>.json в src/data/voiceIndex.json. Запуск из корня проекта. */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
const dir = 'scripts/voice/index'
const target = 'src/data/voiceIndex.json'
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const all = existsSync(target) ? read(target) : {}
for (const f of readdirSync(dir)) all[f.replace('.json', '')] = read(`${dir}/${f}`)
writeFileSync(target, JSON.stringify(all))
console.log(Object.keys(all).join(', '))
