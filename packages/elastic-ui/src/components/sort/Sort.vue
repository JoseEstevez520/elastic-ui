<script setup lang="ts">
import { toRef, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import { provideSortContext, type SortChoice } from './sort.context'

/**
 * Statements to sort into a few kinds: each SortItem is one statement, with the kinds beside it
 * (below it when they don't fit). A wrong kind is marked on its own button and opens the item's
 * reason; the right one settles the item, its kind in its place. Two to four kinds read best.
 */
const props = defineProps<{
  /** The kinds, the same for every item. */
  choices: SortChoice[]
  /** Its name for screen readers: what is being sorted. */
  label?: string
  class?: HTMLAttributes['class']
}>()

const emit = defineEmits<{
  /** An item was placed: in which kind, and whether that was its kind. */
  answer: [payload: { item: string; choice: string; correct: boolean }]
}>()

provideSortContext({
  choices: toRef(props, 'choices'),
  place: (item, choice, correct) => emit('answer', { item, choice, correct }),
})
</script>

<template>
  <div role="group" :aria-label="label" :class="cn('grid gap-2', props.class)">
    <slot />
  </div>
</template>
