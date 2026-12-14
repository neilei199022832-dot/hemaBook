<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Check, CircleCheck, CircleX, RotateCcw } from 'lucide-vue-next'
import { scenes } from '@/fencing/scenes'
import { mistakeScene } from '@/fencing/mistakes'
import { LESSON_Q_LABEL, type LessonQuestion } from '@/lesson/daily'
import FencingScene from '@/components/FencingScene.vue'
import { feedback } from '@/composables/useFeedback'

/** Вопрос урока: один или несколько верных ответов, с анимацией при необходимости */
const props = defineProps<{
  q: LessonQuestion
  /** Сохранённый ответ: вопрос уже отвечен (в том числе до перезагрузки страницы) */
  given?: string[]
}>()
const emit = defineEmits<{ answer: [ids: string[], ok: boolean] }>()

const selection = ref<string[]>([])
watch(
  () => props.q,
  () => (selection.value = [])
)

const answered = computed(() => !!props.given)
const chosen = (id: string) => (answered.value ? !!props.given?.includes(id) : selection.value.includes(id))
const correct = (id: string) => props.q.correct.includes(id)
const isRight = computed(
  () => !!props.given && props.given.length === props.q.correct.length && props.given.every((id) => correct(id))
)

function submit(ids: string[]) {
  if (answered.value || !ids.length) return
  const ok = ids.length === props.q.correct.length && ids.every((id) => correct(id))
  feedback(ok ? 'right' : 'wrong')
  emit('answer', ids, ok)
}
function choose(id: string) {
  if (answered.value) return
  if (!props.q.multi) return submit([id])
  selection.value = selection.value.includes(id) ? selection.value.filter((x) => x !== id) : [...selection.value, id]
}

function optionClass(id: string) {
  if (!answered.value) {
    return chosen(id) ? 'border-primary bg-primary-muted' : 'border-border-default hover:border-border-focus hover:bg-surface-hover'
  }
  if (correct(id) && chosen(id)) return 'border-emerald-500 bg-emerald-500/10'
  if (correct(id)) return 'border-emerald-500 border-dashed'
  if (chosen(id)) return 'border-red-500 bg-red-500/10 lesson-shake'
  return 'border-border-default opacity-60'
}

const verdict = computed(() => {
  if (!answered.value) return ''
  if (isRight.value) return 'Верно.'
  return props.q.multi && props.given?.some((id) => correct(id)) ? 'Не совсем.' : 'Неверно.'
})

const scene = computed(() => {
  const s = props.q.scene
  const base = s ? scenes[s.term] : undefined
  if (!base || !s) return undefined
  return s.mistake ? mistakeScene(base, s.mistake.kind, s.mistake.at ?? 'power', s.mistake.label) : base
})
/** Длинные варианты (объяснения) — в одну колонку */
const long = computed(() => props.q.options.some((o) => o.title.length > 60))
</script>

<template>
  <div class="card flex flex-col gap-4 p-4 sm:p-5">
    <div class="flex flex-wrap items-center gap-2">
      <span class="text-hint text-xs font-medium tracking-wider uppercase">{{ LESSON_Q_LABEL[q.kind] }}</span>
      <span
        v-if="q.review"
        class="inline-flex items-center gap-1 rounded-full bg-primary-muted px-2 py-0.5 text-[11px] font-medium text-primary"
      >
        <RotateCcw class="size-3" /> Повторение
      </span>
    </div>
    <h3 class="text-lg font-semibold sm:text-xl">{{ q.prompt }}</h3>

    <div v-if="scene" class="aspect-[16/9] overflow-hidden rounded-md bg-surface">
      <FencingScene :scene="scene" :active="true" compact class="h-full" />
    </div>

    <div class="grid gap-2" :class="long ? '' : 'sm:grid-cols-2'">
      <button
        v-for="o in q.options"
        :key="o.id"
        class="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors"
        :class="optionClass(o.id)"
        :disabled="answered"
        :role="q.multi ? 'checkbox' : undefined"
        :aria-checked="q.multi ? chosen(o.id) : undefined"
        @click="choose(o.id)"
      >
        <span
          v-if="q.multi"
          class="flex size-5 shrink-0 items-center justify-center rounded border"
          :class="chosen(o.id) ? 'border-primary bg-primary text-content-inverse' : 'border-border-default'"
        >
          <Check v-if="chosen(o.id)" class="size-3.5" />
        </span>
        <span class="flex flex-1 flex-col">
          <span :class="long ? 'text-sm' : 'font-medium'">{{ o.title }}</span>
          <span v-if="o.sub" class="text-hint text-xs">{{ o.sub }}</span>
        </span>
        <CircleCheck v-if="answered && correct(o.id)" class="stamp-in size-5 shrink-0 text-emerald-600" />
        <CircleX v-else-if="answered && chosen(o.id)" class="size-5 shrink-0 text-red-600" />
      </button>
    </div>

    <div v-if="q.multi && !answered" class="flex flex-wrap items-center gap-3">
      <button class="btn btn-primary" :disabled="!selection.length" @click="submit(selection)">Проверить</button>
      <span class="text-hint text-xs">Верных вариантов может быть несколько</span>
    </div>

    <p v-if="answered" class="border-t border-border-default pt-3 text-sm">
      <span :class="isRight ? 'text-emerald-600' : 'text-red-600'" class="font-semibold">{{ verdict }}</span>
      {{ q.explain }}
      <span v-if="q.multi && !isRight" class="text-hint block pt-1 text-xs">
        Пунктирная зелёная рамка — верный вариант, который вы не отметили.
      </span>
    </p>
  </div>
</template>
