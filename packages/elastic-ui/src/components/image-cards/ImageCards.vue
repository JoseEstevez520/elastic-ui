<script setup lang="ts">
import { ref, watch, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import type { ImageCardItem } from './image-cards.types'

/**
 * A grid of real image cards: each picture loads lazily over a soft tray, with its title, one
 * line and its credit under it. An optional `href` makes the whole card a link. No boxes around
 * the pictures, no shadows; it works in one column on a phone and two or three beside it.
 */
const props = withDefaults(
  defineProps<{
    items?: ImageCardItem[]
    /** Columns at the widest size: 2 (default) or 3. */
    columns?: 2 | 3
    label?: string
    class?: HTMLAttributes['class']
  }>(),
  { items: () => [], columns: 2 },
)

const loaded = ref<Record<string, boolean>>({})
const failed = ref<Record<string, boolean>>({})
watch(
  () => props.items,
  () => {
    loaded.value = {}
    failed.value = {}
  },
)

function keyOf(item: ImageCardItem, index: number) {
  return String(item.key ?? item.image ?? index)
}
</script>

<template>
  <div
    :class="cn('not-prose grid gap-4', props.columns === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2', props.class)"
    :aria-label="label"
    role="list"
  >
    <component
      :is="item.href ? 'a' : 'figure'"
      v-for="(item, index) in items"
      :key="keyOf(item, index)"
      :href="item.href"
      :target="item.href ? '_blank' : undefined"
      :rel="item.href ? 'noopener noreferrer' : undefined"
      class="group flex min-w-0 flex-col gap-2"
      :class="item.href && 'focus-ring rounded-[var(--radius-lg)]'"
      role="listitem"
    >
      <div class="relative overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface-sunk">
        <img
          v-if="item.image && !failed[keyOf(item, index)]"
          :src="item.image"
          :alt="item.alt || item.title"
          loading="lazy"
          decoding="async"
          class="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-soft group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          :class="!loaded[keyOf(item, index)] && 'opacity-0'"
          @load="loaded[keyOf(item, index)] = true"
          @error="failed[keyOf(item, index)] = true"
        />
        <div
          v-if="!loaded[keyOf(item, index)] && !failed[keyOf(item, index)]"
          class="pointer-events-none absolute inset-0 animate-pulse bg-surface"
          aria-hidden="true"
        />
        <div
          v-if="failed[keyOf(item, index)]"
          class="grid aspect-[4/3] place-items-center px-3 text-center text-meta text-fg-muted"
        >
          {{ item.alt || item.title }}
        </div>
      </div>
      <div class="flex min-w-0 flex-col gap-0.5">
        <span class="break-words text-label font-medium text-fg">{{ item.title }}</span>
        <span v-if="item.text" class="break-words text-ui leading-relaxed text-fg-secondary">{{ item.text }}</span>
        <span v-if="item.credit" class="break-words text-meta text-fg-muted">{{ item.credit }}</span>
      </div>
    </component>
  </div>
</template>
