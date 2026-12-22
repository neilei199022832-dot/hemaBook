import './index.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { initThemes } from '@/composables/useTheme'
import { registerSW } from '@/pwa/register'
import { cacheVoices } from '@/composables/recordedVoice'
import { vReveal } from '@/directives/reveal'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.directive('reveal', vReveal)

initThemes()

app.mount('#app')

// Офлайн-режим и установка на телефон
registerSW()
cacheVoices()
