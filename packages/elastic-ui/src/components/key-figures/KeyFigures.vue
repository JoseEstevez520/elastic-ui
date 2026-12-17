<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import type { KeyFigureItem } from './key-figures.types'

/**
 * A short row of key figures from the view: each a value, its label and an optional note, in a
 * flat tonal tile. Two columns on a phone, up to three beside it. No shadows, no coloured side
 * stripes; it uses the library's type and tones so it belongs beside Prose and Stat.
 */
const props = withDefaults(
  defineProps<{
    items?: KeyFigureItem[]
    label?: string
    class?: HTMLAttributes['class']
  }>(),
  { items: () => [] },
)
</script>

<template>
  <dl
    :class="cn('not-prose m-0 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 sm:grid-cols-3', props.class)"
    :aria-label="label"
  >
    <div
      v-for="(item, index) in props.items"
      :key="`${item.label}-${index}`"
      class="flex min-w-0 flex-col gap-1 rounded-[var(--radius-lg)] border border-border bg-bg-subtle px-4 py-3"
    >
      <dt class="order-2 break-words text-meta text-fg-muted">{{ item.label }}</dt>
      <dd class="order-1 m-0 break-words text-title font-semibold tracking-tight text-fg">{{ item.value }}</dd>
      <dd v-if="item.note" class="order-3 m-0 break-words text-ui leading-snug text-fg-secondary">{{ item.note }}</dd>
    </div>
  </dl>
</template>
