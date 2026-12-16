<script setup lang="ts">
import { computed, ref, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import { provideQuizContext } from './quiz.context'

/**
 * A question with one right answer among a few QuizOptions. Each option, once picked, says
 * whether it was it and opens its reason under it; a wrong pick is marked and the student tries
 * again, and once the right one is found the others step back, still there to be read. Letters
 * (A, B, C…) or numbers pick an option from the keyboard while the focus is inside.
 *
 * The question itself is the project's: a heading, a line of text, a piece of code above it.
 */
const props = defineProps<{
  /** Its name for screen readers: usually the question. */
  label?: string
  class?: HTMLAttributes['class']
}>()

const emit = defineEmits<{
  /** An option was picked: whether it was the right one, and whether that had been found already. */
  answer: [payload: { value: string; correct: boolean; settled: boolean }]
}>()

/** The options picked, in order. Bind it to keep a quiz's state, or to start one answered. */
const picked = defineModel<string[]>({ default: () => [] })
// The options in order, and which of them are right: a quiz bound to an answered state is solved
// from the start.
const options = ref<{ value: string; correct: boolean }[]>([])
const ids = computed(() => options.value.map((o) => o.value))
const solved = computed(() => options.value.some((o) => o.correct && picked.value.includes(o.value)))

function pick(value: string, correct: boolean) {
  if (picked.value.includes(value)) return
  const settled = solved.value
  picked.value = [...picked.value, value]
  emit('answer', { value, correct, settled })
}

provideQuizContext({ picked, solved, ids, options, pick })

function onKey(e: KeyboardEvent) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.key.length !== 1) return
  if ((e.target as HTMLElement).closest?.('input, textarea, [contenteditable]')) return
  const key = e.key.toLowerCase()
  const at = /[1-9]/.test(key) ? Number(key) - 1 : key >= 'a' && key <= 'z' ? key.charCodeAt(0) - 97 : -1
  const id = ids.value[at]
  if (id === undefined) return
  e.preventDefault()
  ;(e.currentTarget as HTMLElement).querySelectorAll<HTMLButtonElement>('[data-quiz-option]')[at]?.click()
}
</script>

<template>
  <div role="group" :aria-label="label" :class="cn('grid gap-2', props.class)" @keydown="onKey">
    <slot />
  </div>
</template>
