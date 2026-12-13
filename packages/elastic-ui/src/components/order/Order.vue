<script setup lang="ts">
import { computed, ref, type HTMLAttributes } from 'vue'
import { CheckIcon, XIcon } from '../../icons/internal'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import Button from '../button/Button.vue'
import TreeDrag from '../tree-drag/TreeDrag.vue'
import TreeDragHandle from '../tree-drag/TreeDragHandle.vue'
import TreeDragItem from '../tree-drag/TreeDragItem.vue'
import type { TreeDragMove } from '../tree-drag/tree-drag.context'
import { quizOptionVariants } from '../quiz/quiz.variants'

/**
 * Steps to put in order. They are given in the right order and shown shuffled; the student moves
 * them by their grip (or Alt with the arrows) and checks. The ones in their place settle and stay,
 * in the success tint; a wrong one keeps its tray and only its number and a cross turn red (a list
 * of red rows says nothing more and weighs a lot), with the first one's reason, until it is moved. Each step's content is
 * the `default` slot, its reason the `why` slot, both given the step's value.
 */
const props = defineProps<{
  /** The steps' values, in the right order. */
  items: string[]
  /** Its name for screen readers: what is being ordered. */
  label?: string
  /** Replaces the button's "Check". */
  checkLabel?: string
  class?: HTMLAttributes['class']
}>()

defineSlots<{
  default(props: { value: string; index: number }): unknown
  /** Why a step goes where it goes: shown for the first one out of place. */
  why?(props: { value: string }): unknown
}>()

const emit = defineEmits<{
  /** A check: how many steps are in their place, of how many. */
  check: [payload: { right: number; total: number }]
}>()

const labels = useLabels()

// Shuffled once, never into the right order already (unless there is only one way to lay them).
function shuffled(list: string[]): string[] {
  const out = [...list]
  for (let tries = 0; tries < 5; tries++) {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    if (out.some((v, i) => v !== list[i])) break
  }
  return out
}

const order = ref(shuffled(props.items))
const settled = ref(new Set<string>())
const wrong = ref<string[]>([])
const done = ref(false)

function onMove({ id, index }: TreeDragMove) {
  const value = String(id)
  if (done.value || settled.value.has(value)) return
  const rest = order.value.filter((v) => v !== value)
  const next = [...rest.slice(0, index), value, ...rest.slice(index)]
  // A step in its place stays there: a move that would push one aside doesn't happen.
  if ([...settled.value].some((v) => next.indexOf(v) !== order.value.indexOf(v))) return
  order.value = next
  wrong.value = wrong.value.filter((v) => v !== value)
}

function check() {
  const right = order.value.filter((v, i) => v === props.items[i])
  settled.value = new Set(right)
  wrong.value = order.value.filter((v, i) => v !== props.items[i])
  done.value = wrong.value.length === 0
  emit('check', { right: right.length, total: props.items.length })
}

const firstWrong = computed(() => wrong.value[0])
const verdict = computed(() => {
  if (done.value) return labels.allRight
  if (wrong.value.length > 1) return labels.stepsWrong.replace('{count}', String(wrong.value.length))
  return labels.stepWrong.replace('{n}', String(order.value.indexOf(firstWrong.value) + 1))
})
const state = (value: string) => (settled.value.has(value) ? 'right' : wrong.value.includes(value) ? 'wrong' : 'idle')
</script>

<template>
  <div :class="cn('grid gap-3', props.class)">
    <TreeDrag :aria-label="label" class="grid gap-2" @move="onMove">
      <TreeDragItem
        v-for="(value, index) in order"
        :id="value"
        :key="value"
        :index="index"
        :parent-id="null"
        handle
        :class="cn(quizOptionVariants({ state: state(value) === 'right' ? 'right' : 'idle' }), 'flex items-start gap-3 px-4 py-2.5')"
      >
        <span
          aria-hidden="true"
          :class="cn(
            'mt-0.5 grid size-6 flex-none place-items-center rounded-full font-mono text-meta tabular-nums',
            state(value) === 'right'
              ? 'bg-success text-bg'
              : state(value) === 'wrong'
                ? 'bg-[color:color-mix(in_oklab,var(--color-danger)_18%,var(--color-bg-subtle))] text-danger'
                : 'bg-[color:var(--color-bg-inset)] text-fg-secondary',
          )"
        >{{ index + 1 }}</span>
        <span class="min-w-0 flex-1 break-words text-copy text-fg"><slot :value="value" :index="index" /></span>
        <CheckIcon v-if="state(value) === 'right'" class="mt-0.5 size-5 flex-none text-success" :aria-label="labels.answerRight" />
        <XIcon v-else-if="state(value) === 'wrong'" class="mt-0.5 size-5 flex-none text-danger" :aria-label="labels.answerWrong" />
        <TreeDragHandle v-if="!done && !settled.has(value)" class="mt-0.5 flex-none text-fg-muted" />
      </TreeDragItem>
    </TreeDrag>
    <div class="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 text-label" role="status">
      <template v-if="done || firstWrong">
        <span :class="cn('inline-flex animate-blur-in items-center gap-1.5 font-medium', done ? 'text-success' : 'text-danger')">
          <CheckIcon v-if="done" class="size-4" aria-hidden="true" />
          <XIcon v-else class="size-4" aria-hidden="true" />{{ verdict }}
        </span>
        <span v-if="firstWrong && $slots.why" :key="firstWrong" class="basis-full animate-blur-in text-fg-secondary"><slot name="why" :value="firstWrong" /></span>
      </template>
      <Button v-if="!done" size="sm" class="ml-auto" @click="check">{{ checkLabel ?? labels.check }}</Button>
    </div>
  </div>
</template>
