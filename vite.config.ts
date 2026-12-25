import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import VueDevtools from 'vite-plugin-vue-devtools'
import { defineConfig, type Plugin } from 'vite'

/**
 * GitHub Pages не умеет отдавать index.html для любых путей (SPA-fallback).
 * Копия index.html под именем 404.html решает это: прямые ссылки вроде
 * /hemaBook/techniques/zornhau открываются, а дальше маршрут обрабатывает vue-router.
 */
const spaFallback = (): Plugin => ({
  name: 'spa-404-fallback',
  apply: 'build',
  closeBundle() {
    const dist = resolve(__dirname, 'dist')
    copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'))
  }
})

/** Все файлы папки public (иконки, манифест) — тоже нужны без сети */
const listFiles = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? listFiles(full) : [full]
  })

/**
 * Файлы MediaPipe (WebAssembly) для проверки техники по камере: берём из node_modules
 * и отдаём по адресу mediapipe/wasm/ — в разработке через сервер, в сборке как файлы.
 * Так библиотека не зависит от CDN и работает без сети.
 */
const MEDIAPIPE_WASM = resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm')
const mediapipeWasm = (): Plugin => ({
  name: 'mediapipe-wasm',
  configureServer(server) {
    server.middlewares.use('/mediapipe/wasm', (req, res, next) => {
      const file = join(MEDIAPIPE_WASM, (req.url ?? '').split('?')[0])
      if (!file.startsWith(MEDIAPIPE_WASM) || !existsSync(file) || statSync(file).isDirectory()) return next()
      res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
      res.end(readFileSync(file))
    })
  },
  generateBundle() {
    if (!existsSync(MEDIAPIPE_WASM)) return
    for (const name of readdirSync(MEDIAPIPE_WASM)) {
      this.emitFile({ type: 'asset', fileName: `mediapipe/wasm/${name}`, source: readFileSync(join(MEDIAPIPE_WASM, name)) })
    }
  }
})

/** Хеш файлов рыцаря — часть их адреса: новая модель получает новый адрес и не берётся из старого кэша */
const knightVersion = () => {
  const hash = createHash('sha256')
  for (const file of listFiles(resolve(__dirname, 'public/models/knight')).sort()) hash.update(readFileSync(file))
  return hash.digest('hex').slice(0, 12)
}

/**
 * Тяжёлые файлы не сохраняем при установке: камера и гравюры кэшируются при первом показе, голоса — в фоне (cacheVoices)
 */
const LAZY = ['mediapipe/', 'models/', 'voice/', 'plates/']

/**
 * Офлайн-режим без зависимостей: после сборки создаёт sw.js из шаблона pwa/sw.js
 * со списком всех файлов сборки. Версия — хеш содержимого, поэтому любое изменение
 * учебника даёт новую версию воркера, и приложение предложит обновиться.
 */
const offlineSw = (): Plugin => {
  let publicDir = ''
  return {
    name: 'offline-sw',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir
    },
    generateBundle(_, bundle) {
      const hash = createHash('sha256')
      const files = new Set<string>(['index.html'])
      for (const [name, item] of Object.entries(bundle)) {
        if (name.endsWith('.map') || LAZY.some((p) => name.startsWith(p))) continue
        files.add(name)
        hash.update(name).update(item.type === 'chunk' ? item.code : item.source)
      }
      for (const full of listFiles(publicDir)) {
        const name = relative(publicDir, full).split('\\').join('/')
        if (LAZY.some((p) => name.startsWith(p))) continue
        files.add(name)
        hash.update(name).update(readFileSync(full))
      }
      const list = [...files].sort().map((f) => `./${f}`)
      const source = readFileSync(resolve(__dirname, 'pwa/sw.js'), 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 12))
        .replace('self.__PRECACHE__', JSON.stringify(['./', ...list]))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    }
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  /**
   * Сайт на GitHub Pages живёт по адресу https://<user>.github.io/<repo>/,
   * поэтому при сборке нужен префикс /<repo>/. В GitHub Actions он берётся из имени
   * репозитория (BASE_PATH), локально по умолчанию — /hemaBook/.
   * Для репозитория <user>.github.io укажите BASE_PATH=/
   */
  base: command === 'build' || isPreview ? (process.env.BASE_PATH ?? '/hemaBook/') : '/',
  define: { __KNIGHT_VERSION__: JSON.stringify(knightVersion()) },
  server: {
    port: 5173
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  plugins: [vue(), tailwindcss(), VueDevtools(), mediapipeWasm(), spaFallback(), offlineSw()]
}))
