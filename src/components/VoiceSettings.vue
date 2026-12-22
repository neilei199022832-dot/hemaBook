<script setup lang="ts">
import { Volume2 } from 'lucide-vue-next'
import { VOICE_SAMPLE } from '@/data/voicePhrases'
import {
  DEVICE_VOICE,
  onlyRobotVoice,
  russianVoices,
  speak,
  voiceLabel,
  voiceRate,
  voiceUri
} from '@/composables/useSpeech'

/** Выбор голоса и скорости речи: общий для тренажёра и камеры */
const RATES = [
  { value: 0.85, label: 'Медленно' },
  { value: 1, label: 'Обычно' },
  { value: 1.2, label: 'Быстро' }
]
</script>

<template>
  <div class="flex flex-col gap-2 text-sm">
    <div class="flex flex-wrap items-end gap-2">
      <label v-if="russianVoices.length" class="flex min-w-0 flex-1 basis-52 flex-col gap-1">
        <span class="text-hint text-xs">Голос</span>
        <select v-model="voiceUri" class="input-base cursor-pointer py-1 text-sm">
          <option value="">Записанный голос</option>
          <option :value="DEVICE_VOICE">Лучший голос устройства</option>
          <option v-for="v in russianVoices" :key="v.voiceURI" :value="v.voiceURI">{{ voiceLabel(v) }}</option>
        </select>
      </label>
      <label class="flex flex-col gap-1">
        <span class="text-hint text-xs">Скорость</span>
        <select v-model.number="voiceRate" class="input-base cursor-pointer py-1 text-sm">
          <option v-for="r in RATES" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>
      </label>
      <button type="button" class="btn-ghost" @click="speak(VOICE_SAMPLE)"><Volume2 class="size-4" /> Послушать</button>
    </div>
    <p v-if="voiceUri && onlyRobotVoice" class="text-hint text-xs">
      На устройстве только старые голоса, они звучат механически. Лучше выбрать записанный голос. 
      Живые голоса есть и в Microsoft Edge (нужен интернет).
    </p>
  </div>
</template>
