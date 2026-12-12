<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch, type HTMLAttributes } from 'vue'
import { CheckIcon, XIcon } from '../../icons/internal'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import Collapsible from '../collapsible/Collapsible.vue'
import CollapsibleContent from '../collapsible/CollapsibleContent.vue'
import { useQuizContext } from './quiz.context'
import { quizMarkVariants, quizOptionVariants, type QuizOptionState } from './quiz.variants'

/**
 * One answer: its letter, its text, and the reason it is right or not, which opens under it once
 * it is picked. A wrong pick gives a small shake, so the miss is felt as well as seen.
 */
const props = defineProps<{
  /** Its value in the Quiz's model; one is made up when it is not given. */
  value?: string
  /** The right answer. */
  correct?: boolean
  /** Its text in a monospaced face, for an answer that is code or a program's output. */
  mono?: boolean
  class?: HTMLAttributes['class']
}>()

defineSlots<{
  default?(): unknown
  /** Why it is the answer, or what it gets wrong. */
  why?(): unknown
}>()

const quiz = useQuizContext()
const labels = useLabels()
const value = props.value ?? useId()

// Options count themselves in as they set up, which is the order they appear in.
const entry = { value, correct: !!props.correct }
quiz.options.value.push(entry)
onBeforeUnmount(() => {
  const i = quiz.options.value.indexOf(entry)
  if (i >= 0) quiz.options.value.splice(i, 1)
})

const index = computed(() => quiz.ids.value.indexOf(value))
const letter = computed(() => String.fromCharCode(65 + Math.max(index.value, 0)))
const isPicked = computed(() => quiz.picked.value.includes(value))
const state = computed<QuizOptionState>(() =>
  isPicked.value ? (props.correct ? 'right' : 'wrong') : quiz.solved.value ? 'aside' : 'idle',
)

const shaking = ref(false)
watch(isPicked, (now, before) => {
  if (!now || before || props.correct || quiz.solved.value) return
  shaking.value = true
  setTimeout(() => (shaking.value = false), 320)
})
</script>

<template>
  <Collapsible :open="isPicked" :class="cn(quizOptionVariants({ state }), shaking && 'motion-safe:animate-quiz-shake', props.class)">
    <button
      type="button"
      data-quiz-option
      :aria-pressed="isPicked"
      class="focus-ring flex w-full items-start gap-3 rounded-[inherit] px-4 py-3 text-left text-copy text-fg"
      @click="quiz.pick(value, !!correct)"
    >
      <span aria-hidden="true" :class="quizMarkVariants({ state })">{{ letter }}</span>
      <span :class="cn('min-w-0 flex-1 whitespace-pre-line break-words', mono && 'font-mono text-ui leading-6')"><slot /></span>
      <CheckIcon v-if="state === 'right'" class="mt-0.5 size-5 flex-none text-success" :aria-label="labels.answerRight" />
      <XIcon v-else-if="isPicked" class="mt-0.5 size-5 flex-none text-danger" :aria-label="labels.answerWrong" />
    </button>
    <CollapsibleContent v-if="$slots.why" class="pb-3 pl-13 pr-4 text-label">
      <slot name="why" />
    </CollapsibleContent>
  </Collapsible>
</template>
