<script setup lang="ts">
import { computed, onBeforeUnmount, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import { useCodeGapsContext } from './code-gaps.context'

/**
 * One gap in the code, typed in place: a tray the width of its answer, in the code's own face,
 * lifting to the raised tone on focus as every field does.
 * Wrong once checked, it takes the danger tint until it is typed in again; right, the success
 * tint, and it stays as it is.
 */
const props = defineProps<{
  /** Its name, unique in its CodeGaps. */
  name: string
  /** What it takes: the right answers, or a RegExp for free text. */
  accept: readonly string[] | RegExp
  /** Why a wrong answer is wrong: what to look at, never the answer. */
  why?: string
  /** Its width in characters; 8 when not given. */
  width?: number
  class?: HTMLAttributes['class']
}>()

const ctx = useCodeGapsContext()
const labels = useLabels()

// Gaps count themselves in as they set up, which is the order they appear in.
const entry = { name: props.name, accept: props.accept, why: props.why }
ctx.gaps.value.push(entry)
onBeforeUnmount(() => {
  const i = ctx.gaps.value.indexOf(entry)
  if (i >= 0) ctx.gaps.value.splice(i, 1)
})

const index = computed(() => ctx.gaps.value.indexOf(entry))
const state = computed(() => ctx.states.value[props.name] ?? '')
const value = computed({
  get: () => ctx.typed.value[props.name] ?? '',
  set: (text: string) => {
    ctx.typed.value = { ...ctx.typed.value, [props.name]: text }
    // A wrong mark goes as soon as it is typed in again: only a check says it is right.
    if (state.value === 'wrong') ctx.states.value = { ...ctx.states.value, [props.name]: '' }
  },
})
</script>

<template>
  <input
    v-model="value"
    type="text"
    :data-code-gap="name"
    :readonly="state === 'right'"
    :aria-label="labels.gap.replace('{n}', String(index + 1))"
    :aria-invalid="state === 'wrong'"
    autocapitalize="off"
    autocomplete="off"
    autocorrect="off"
    spellcheck="false"
    :style="{ width: `${(width ?? 8) + 1}ch` }"
    :class="cn(
      'mx-0.5 inline-block rounded-[var(--radius-sm,6px)] px-[0.5ch] align-baseline font-mono text-[length:inherit] leading-[inherit] text-fg outline-none transition-colors duration-150',
      state === 'right'
        ? 'bg-[color:color-mix(in_oklab,var(--color-success)_18%,transparent)] text-success'
        : state === 'wrong'
          ? 'bg-[color:color-mix(in_oklab,var(--color-danger)_16%,transparent)]'
          : 'bg-[color:var(--color-bg-inset)] focus:bg-[color:var(--color-surface-raised)]',
      props.class,
    )"
    @focus="($event.target as HTMLInputElement).select()"
    @keydown.enter.prevent="ctx.advance(name)"
  />
</template>
