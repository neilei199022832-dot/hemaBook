#!/usr/bin/env node
/** Листы кадров и числовые метрики сцен. Справка: node shoot.mjs --help */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { build } from 'esbuild'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '../../../..')
const PUBLIC = join(ROOT, 'public')
const VIEWS = ['side', 'front', 'back', 'top']
const RENDERS = ['2d', '3d', 'model']

const HELP = `node shoot.mjs <id...> [параметры]
  --list              показать id всех сцен
  --render 2d|3d|model  SVG, рыцари из примитивов или модель из Blender (по умолчанию 2d)
  --views side,front,back,top  ракурсы (по умолчанию side,front)
  --mid               добавить середины переходов
  --guard <id>        исходная стойка
  --mistake <kind[@guard|power]>  показать ошибку
  --metrics           только числа, без картинок
  --out <папка>       куда сохранить PNG (по умолчанию временная папка)`

const { values: o, positionals: ids } = parseArgs({
  allowPositionals: true,
  options: {
    list: { type: 'boolean' }, help: { type: 'boolean' }, mid: { type: 'boolean', default: false },
    metrics: { type: 'boolean' }, render: { type: 'string', default: '2d' },
    views: { type: 'string', default: 'side,front' }, guard: { type: 'string' },
    mistake: { type: 'string' }, out: { type: 'string' }
  }
})
const die = (msg) => {
  console.error(msg)
  process.exit(1)
}
if (o.help || (!o.list && !ids.length)) {
  console.log(HELP)
  process.exit(0)
}

const job = { ids, views: o.views.split(','), render: o.render, mid: o.mid, guard: o.guard, mistake: o.mistake }
if (!RENDERS.includes(job.render)) die(`--render: ${RENDERS.join(', ')}`)
if (job.views.some((v) => !VIEWS.includes(v))) die(`--views: ${VIEWS.join(', ')}`)

const tmp = mkdtempSync(join(tmpdir(), 'scene-shots-'))
const bundle = (entry, outfile, extra) =>
  build({
    entryPoints: [join(HERE, entry)], outfile, bundle: true, logLevel: 'error',
    alias: { '@': join(ROOT, 'src') }, define: { 'import.meta.env.BASE_URL': '"/"' }, ...extra
  })
const clean = () => {
  try {
    rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  } catch {
    // Браузер ещё держит профиль — временную папку уберёт система
  }
}

async function numbers() {
  const file = join(tmp, 'metrics.mjs')
  await bundle('metrics.ts', file, { format: 'esm', platform: 'node' })
  const m = await import(pathToFileURL(file).href)
  if (o.list) return console.log(m.allIds().join('\n'))
  const unknown = ids.filter((id) => !m.allIds().includes(id))
  if (unknown.length) throw new Error(`Нет сцен: ${unknown.join(', ')}. Список: --list`)
  if (!o.metrics) return
  for (const id of ids) {
    const r = m.metrics(id, job)
    console.log(`\n# ${id}`)
    for (const row of r.rows) console.log(JSON.stringify(row))
    console.log('рывки, см за 1/60 с:', JSON.stringify(r.jumps))
  }
}

function findBrowser() {
  const win = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean)
  const list = [
    process.env.BROWSER_PATH,
    ...win.flatMap((p) => [join(p, 'Google/Chrome/Application/chrome.exe'), join(p, 'Microsoft/Edge/Application/msedge.exe')]),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'
  ]
  return list.find((p) => p && existsSync(p)) ?? die('Нужен Chrome или Edge; путь можно задать в BROWSER_PATH')
}

async function pictures() {
  await bundle('page.ts', join(tmp, 'page.js'), { format: 'iife' })
  const out = resolve(o.out ?? join(tmpdir(), 'hema-shots'))
  mkdirSync(out, { recursive: true })
  const types = { '.jpg': 'image/jpeg', '.png': 'image/png', '.glb': 'model/gltf-binary' }
  let finish
  const done = new Promise((ok, fail) => (finish = (err) => (err ? fail(new Error(err)) : ok())))
  const body = async (req) => {
    const parts = []
    for await (const p of req) parts.push(p)
    return Buffer.concat(parts)
  }
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x')
    if (url.pathname === '/') return res.setHeader('Content-Type', 'text/html; charset=utf-8').end('<!doctype html><meta charset="utf-8"><body><script src="/page.js"></script>')
    if (url.pathname === '/page.js') return res.setHeader('Content-Type', 'text/javascript; charset=utf-8').end(readFileSync(join(tmp, 'page.js')))
    if (url.pathname === '/job') return res.end(JSON.stringify(job))
    if (url.pathname === '/shot') {
      const id = url.searchParams.get('id')
      if (!ids.includes(id)) return res.writeHead(400).end()
      const tag = [id, job.render, job.guard, job.mistake, job.mid && 'mid'].filter(Boolean).join('-').replace(/[^\w.-]/g, '_')
      const file = join(out, `${tag}.png`)
      writeFileSync(file, await body(req))
      console.log(file)
      return res.end()
    }
    if (url.pathname === '/done') {
      const err = (await body(req)).toString()
      res.end()
      return finish(err)
    }
    const file = resolve(PUBLIC, `.${decodeURIComponent(url.pathname)}`)
    if (!file.startsWith(PUBLIC + sep) || !existsSync(file)) return res.writeHead(404).end()
    res.setHeader('Content-Type', types[extname(file)] ?? 'application/octet-stream').end(readFileSync(file))
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const browser = spawn(findBrowser(), [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--force-device-scale-factor=1',
    `--user-data-dir=${join(tmp, 'profile')}`, `http://127.0.0.1:${server.address().port}/`
  ], { stdio: 'ignore' })
  browser.on('error', (e) => finish(String(e)))
  const limit = 60_000 + ids.length * 60_000
  const timer = setTimeout(() => finish(`Браузер не ответил за ${limit / 1000} с`), limit)
  try {
    await done
  } finally {
    clearTimeout(timer)
    const gone = new Promise((r) => (browser.exitCode !== null ? r() : browser.once('exit', r)))
    browser.kill()
    await Promise.race([gone, new Promise((r) => setTimeout(r, 3000))])
    server.closeAllConnections()
    server.close()
  }
}

try {
  await numbers()
  if (!o.list && !o.metrics) await pictures()
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
} finally {
  clean()
}
