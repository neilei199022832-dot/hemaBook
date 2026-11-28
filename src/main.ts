import './index.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { initThemes } from '@/composables/useTheme'

const app = createApp(App)

app.use(createPinia())
app.use(router)

initThemes()

app.mount('#app')
