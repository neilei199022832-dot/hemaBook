import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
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
  plugins: [vue(), tailwindcss(), VueDevtools(), spaFallback()]
}))
