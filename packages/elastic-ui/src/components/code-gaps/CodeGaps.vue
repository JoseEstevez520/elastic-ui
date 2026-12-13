<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, type HTMLAttributes } from 'vue'
import { CheckIcon, XIcon } from '../../icons/internal'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import Button from '../button/Button.vue'
import { gapIsRight, provideCodeGapsContext, type CodeGapEntry, type GapState } from './code-gaps.context'

/**
 * Code with gaps to type in. The code is the project's own (a CodeBlock, coloured as it likes),
 * with a CodeGap wherever a gap goes; CodeGaps holds them, checks them and says how it went.
 * Checking marks the gaps that are wrong and gives the first one's reason, never its answer.
 * Enter goes to the next gap still open, and checks from the last.
 */
const props = defineProps<{
  /** Its name for screen readers: what is being written. */
  label?: string
  /** Replaces the button's "Check". */
  checkLabel?: string
  class?: HTMLAttributes['class']
}>()

defineSlots<{
  default?(): unknown
  /** The reason under the verdict, for a project that writes it with more than text; gets the
   *  first wrong gap (`gap`, its name) and its `why`. */
  why?(props: { gap: string; why: string }): unknown
}>()

const emit = defineEmits<{
  /** A check: how many gaps are right, of how many. */
  check: [payload: { right: number; total: number }]
}>()

/** What is typed in each gap, by its name. */
const typed = defineModel<Record<string, string>>({ default: () => ({}) })
const labels = useLabels()
const gaps = ref<CodeGapEntry[]>([])
const states = ref<Record<string, GapState>>({})
const checked = ref(false)
const root = useTemplateRef<HTMLFormElement>('root')

const firstWrong = computed(() => gaps.value.findIndex((g) => states.value[g.name] === 'wrong'))
const wrongCount = computed(() => gaps.value.filter((g) => states.value[g.name] === 'wrong').length)
const allRight = computed(() => checked.value && gaps.value.length > 0 && gaps.value.every((g) => states.value[g.name] === 'right'))

const focusGap = (name: string) => root.value?.querySelector<HTMLInputElement>(`[data-code-gap="${CSS.escape(name)}"]`)?.focus()

function check() {
  checked.value = true
  const next: Record<string, GapState> = {}
  for (const g of gaps.value) next[g.name] = gapIsRight(typed.value[g.name], g.accept) ? 'right' : 'wrong'
  states.value = next
  const right = gaps.value.filter((g) => next[g.name] === 'right').length
  emit('check', { right, total: gaps.value.length })
  if (firstWrong.value >= 0) nextTick(() => focusGap(gaps.value[firstWrong.value].name))
}

function advance(name: string) {
  const at = gaps.value.findIndex((g) => g.name === name)
  const open = gaps.value.slice(at + 1).find((g) => states.value[g.name] !== 'right')
  if (open) focusGap(open.name)
  else check()
}

provideCodeGapsContext({ gaps, typed, states, advance })

const verdict = computed(() => {
  if (allRight.value) return labels.allRight
  if (wrongCount.value > 1) return labels.gapsWrong.replace('{count}', String(wrongCount.value))
  return labels.gapWrong.replace('{n}', String(firstWrong.value + 1))
})
const reason = computed(() => (firstWrong.value >= 0 ? gaps.value[firstWrong.value].why ?? '' : ''))
const reasonName = computed(() => (firstWrong.value >= 0 ? gaps.value[firstWrong.value].name : ''))
</script>

<template>
  <form ref="root" :aria-label="label" :class="cn('grid gap-3', props.class)" @submit.prevent="check">
    <slot />
    <div class="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 text-label" role="status">
      <template v-if="allRight || firstWrong >= 0">
        <span :class="cn('inline-flex animate-blur-in items-center gap-1.5 font-medium', allRight ? 'text-success' : 'text-danger')">
          <CheckIcon v-if="allRight" class="size-4" aria-hidden="true" />
          <XIcon v-else class="size-4" aria-hidden="true" />{{ verdict }}
        </span>
        <span v-if="reason" :key="reason" class="basis-full animate-blur-in text-fg-secondary"><slot name="why" :gap="reasonName" :why="reason">{{ reason }}</slot></span>
      </template>
      <Button v-if="!allRight" type="submit" size="sm" class="ml-auto">{{ checkLabel ?? labels.check }}</Button>
    </div>
  </form>
</template>
