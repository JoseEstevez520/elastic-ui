<script setup lang="ts">
import type { HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'

/**
 * A clip played in place with the browser's own controls: `controls`, `preload="metadata"` and
 * `playsinline`, so it stays on the page and waits to download the rest until it is played. The
 * frame keeps a 16:9 box while the metadata arrives so the page does not jump; a title and a quiet
 * line sit under it, as on GalleryItem. No autoplay: sound is the person's to start.
 */
defineEmits<{ ended: [] }>()

const props = defineProps<{
  src: string
  /** A picture shown until play: a poster URL or the clip's own first frame. */
  poster?: string
  /** The clip's name, under it. */
  title?: string
  /** A quiet line under the title: its size, its length… */
  meta?: string
  /** Its name for screen readers when no title is shown. */
  label?: string
  class?: HTMLAttributes['class']
}>()
</script>

<template>
  <figure :class="cn('flex flex-col gap-2', props.class)">
    <video
      :src="src"
      :poster="poster"
      :aria-label="label || title || undefined"
      controls
      preload="metadata"
      playsinline
      @ended="$emit('ended')"
      class="aspect-video w-full rounded-[var(--radius-lg)] bg-[color:var(--color-surface-sunk)] object-contain"
    />
    <figcaption v-if="title || meta || $slots.caption" class="flex flex-col">
      <span v-if="title" class="text-label text-fg">{{ title }}</span>
      <span v-if="meta" class="text-meta text-fg-muted">{{ meta }}</span>
      <slot name="caption" />
    </figcaption>
  </figure>
</template>
