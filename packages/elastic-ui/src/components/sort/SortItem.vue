<script setup lang="ts">
import { computed, ref, useId, type HTMLAttributes } from 'vue'
import { CheckIcon, XIcon } from '../../icons/internal'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import Collapsible from '../collapsible/Collapsible.vue'
import CollapsibleContent from '../collapsible/CollapsibleContent.vue'
import { quizOptionVariants } from '../quiz/quiz.variants'
import { useSortContext } from './sort.context'

/**
 * One statement and the kinds it could be. A wrong kind is marked on its own button, shakes, and
 * opens the reason under the statement; the right one settles it: the buttons go and its kind
 * comes into focus in their place.
 */
const props = defineProps<{
  /** The value of its kind among the Sort's choices. */
  answer: string
  /** Its name in the Sort's `answer` event; one is made up when it is not given. */
  value?: string
  class?: HTMLAttributes['class']
}>()

defineSlots<{
  default?(): unknown
  /** Why it is of its kind, or what a wrong pick gets wrong. */
  why?(): unknown
}>()

const sort = useSortContext()
const labels = useLabels()
const value = props.value ?? useId()
const tried = ref<string[]>([])
const settled = ref(false)
const shaking = ref('')
const kind = computed(() => sort.choices.value.find((c) => c.value === props.answer))

function pick(choice: string) {
  if (settled.value || tried.value.includes(choice)) return
  const correct = choice === props.answer
  sort.place(value, choice, correct)
  if (correct) {
    settled.value = true
    return
  }
  tried.value = [...tried.value, choice]
  shaking.value = choice
  setTimeout(() => (shaking.value = ''), 320)
}
</script>

<template>
  <Collapsible :open="tried.length > 0 && !settled" :class="cn(quizOptionVariants({ state: settled ? 'right' : 'idle' }), 'hover:bg-[color:var(--quiz-option-bg,var(--color-bg-subtle))]', props.class)">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
      <!-- The kinds sit beside the statement while both fit; long ones drop below it rather than
           squeeze it to a word per line. -->
      <span class="min-w-0 flex-[1_1_14rem] break-words text-copy text-fg"><slot /></span>
      <span v-if="settled" class="inline-flex animate-blur-in items-center gap-1.5 text-label font-medium text-success">
        <CheckIcon class="size-4" :aria-label="labels.answerRight" />{{ kind?.label }}
      </span>
      <span v-else class="ml-auto flex flex-wrap justify-end gap-1.5">
        <button
          v-for="c in sort.choices.value"
          :key="c.value"
          type="button"
          :disabled="tried.includes(c.value)"
          :class="cn(
            'focus-ring inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-label transition-colors duration-150',
            tried.includes(c.value)
              ? 'bg-[color:color-mix(in_oklab,var(--color-danger)_12%,var(--color-bg-subtle))] text-danger'
              : 'bg-[color:var(--color-bg-inset)] text-fg hover:bg-[color:color-mix(in_oklab,var(--color-fg)_12%,var(--color-bg-inset))]',
            shaking === c.value && 'motion-safe:animate-quiz-shake',
          )"
          @click="pick(c.value)"
        >
          <XIcon v-if="tried.includes(c.value)" class="size-3.5" :aria-label="labels.answerWrong" />{{ c.label }}
        </button>
      </span>
    </div>
    <CollapsibleContent v-if="$slots.why" class="-mt-1 px-4 text-label">
      <slot name="why" />
    </CollapsibleContent>
  </Collapsible>
</template>
