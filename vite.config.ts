import { createHash } from 'node:crypto'
import { copyFileSync, readdirSync, readFileSync, statSync } from 'node:fs'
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
        if (name.endsWith('.map')) continue
        files.add(name)
        hash.update(name).update(item.type === 'chunk' ? item.code : item.source)
      }
      for (const full of listFiles(publicDir)) {
        const name = relative(publicDir, full).split('\\').join('/')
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
export default defineConfig(({ command }) => ({
  /**
   * Сайт на GitHub Pages живёт по адресу https://<user>.github.io/<repo>/,
   * поэтому при сборке нужен префикс /<repo>/. В GitHub Actions он берётся из имени
   * репозитория (BASE_PATH), локально по умолчанию — /hemaBook/.
   * Для репозитория <user>.github.io укажите BASE_PATH=/
   */
  base: command === 'build' ? (process.env.BASE_PATH ?? '/hemaBook/') : '/',
  server: {
    port: 5173
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  plugins: [vue(), tailwindcss(), VueDevtools(), spaFallback(), offlineSw()]
}))
