<script setup lang="ts">
import { ref, watch, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import Button from '../button/Button.vue'
import type { ImagePart } from './image-parts.types'

/**
 * A real image with its parts listed as buttons under it: no markers are placed on the picture,
 * because the app does not know where an arbitrary image's parts are. Pressing a part selects it
 * and shows its sentence; one part is open at a time. The image loads lazily, with a soft tray
 * while it arrives, then takes the picture's own proportions, so it never holds up the content around it. Credit and caption sit under it.
 */
const props = withDefaults(
  defineProps<{
    src: string
    alt: string
    parts?: ImagePart[]
    caption?: string
    /** Attribution line shown under the image. */
    credit?: string
    /** Link for the credit, when the source page is known. */
    creditHref?: string
    /** What the image is, for screen readers. */
    label?: string
    class?: HTMLAttributes['class']
  }>(),
  { parts: () => [] },
)

const selected = defineModel<number | null>('selected', { default: null })
const loaded = ref(false)
const failed = ref(false)
/** The picture's own proportions once it has arrived, so it fills the tray without grey bars. */
const ratio = ref(4 / 3)

watch(
  () => props.src,
  () => {
    loaded.value = false
    failed.value = false
    ratio.value = 4 / 3
  },
)

function onLoad(event: Event) {
  const img = event.target as HTMLImageElement
  loaded.value = true
  if (img.naturalWidth && img.naturalHeight) ratio.value = Math.min(2, Math.max(0.8, img.naturalWidth / img.naturalHeight))
}

function toggle(index: number) {
  selected.value = selected.value === index ? null : index
}
</script>

<template>
  <figure :class="cn('not-prose flex flex-col gap-3', props.class)" :aria-label="label">
    <div class="relative overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface-sunk">
      <img
        v-if="src && !failed"
        :src="src"
        :alt="alt"
        loading="lazy"
        decoding="async"
        class="w-full object-contain"
        :class="!loaded && 'opacity-0'"
        :style="{ aspectRatio: ratio }"
        @load="onLoad"
        @error="failed = true"
      />
      <div
        v-if="!loaded && !failed"
        class="pointer-events-none absolute inset-0 animate-pulse bg-surface"
        aria-hidden="true"
      />
      <div v-if="failed" class="grid aspect-[4/3] place-items-center px-4 text-center text-label text-fg-muted">
        {{ alt }}
      </div>
    </div>

    <div v-if="parts.length" class="flex flex-wrap gap-2" role="group" :aria-label="label">
      <Button
        v-for="(part, index) in parts"
        :key="part.key ?? index"
        type="button"
        size="sm"
        :variant="selected === index ? 'solid' : 'outline'"
        :aria-pressed="selected === index"
        class="h-auto max-w-full justify-start whitespace-normal py-1.5 text-left"
        @click="toggle(index)"
      >
        <span class="shrink-0 text-meta tabular-nums opacity-70">{{ index + 1 }}</span>
        <span class="min-w-0 break-words">{{ part.title }}</span>
      </Button>
    </div>

    <div
      v-if="selected !== null && parts[selected]"
      class="rounded-[var(--radius-lg)] border border-border bg-bg-subtle p-3 text-ui text-fg-secondary"
      role="region"
      :aria-label="parts[selected].title"
    >
      <p class="m-0 font-medium text-fg">{{ parts[selected].title }}</p>
      <p v-if="parts[selected].text" class="m-0 mt-1 leading-relaxed">{{ parts[selected].text }}</p>
    </div>

    <figcaption
      v-if="caption || credit"
      class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-meta text-fg-muted"
    >
      <span v-if="caption">{{ caption }}</span>
      <a
        v-if="credit && creditHref"
        :href="creditHref"
        target="_blank"
        rel="noopener noreferrer"
        class="underline underline-offset-2 hover:text-fg"
      >{{ credit }}</a>
      <span v-else-if="credit">{{ credit }}</span>
    </figcaption>
  </figure>
</template>
