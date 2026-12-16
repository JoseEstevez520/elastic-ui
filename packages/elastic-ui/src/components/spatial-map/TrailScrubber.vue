<script setup lang="ts">
import { computed, ref, useTemplateRef, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'

/**
 * A slim scrubber over a session's trail: one dot per visit, the current one in the accent and
 * the path behind it lit. Drag, click or use the arrow keys to move along the trail; it emits
 * `seek(index)` so the map or the view can follow.
 */
const props = withDefaults(
  defineProps<{
    trail: string[]
    /** Titles by id, for tooltips and what screen readers hear. */
    titles?: Record<string, string>
    /** The visit shown as current. Unset, the last one sought is kept. */
    current?: number
    label?: string
    class?: HTMLAttributes['class']
  }>(),
  {},
)

const emit = defineEmits<{
  seek: [index: number]
}>()

const labels = useLabels()
const root = useTemplateRef<HTMLElement>('root')
const picked = ref<number | null>(null)

const last = computed(() => Math.max(0, props.trail.length - 1))
const active = computed(() => {
  const index = props.current ?? picked.value ?? last.value
  return Math.min(last.value, Math.max(0, index))
})
const fraction = (index: number) => (props.trail.length <= 1 ? 0.5 : index / (props.trail.length - 1))
const position = (index: number) => {
  const f = fraction(index)
  return `calc(0.75rem + ${(f * 100).toFixed(3)}% - ${(f * 1.5).toFixed(3)}rem)`
}
const progress = computed(() => {
  if (props.trail.length <= 1) return '0px'
  const f = fraction(active.value)
  return `calc(${(f * 100).toFixed(3)}% - ${(f * 1.5).toFixed(3)}rem)`
})
const valueText = computed(() => {
  const id = props.trail[active.value]
  const title = id ? props.titles?.[id] : undefined
  return `${active.value + 1} / ${Math.max(1, props.trail.length)}${title ? ` · ${title}` : ''}`
})

function seek(index: number) {
  if (!props.trail.length) return
  const next = Math.min(last.value, Math.max(0, index))
  picked.value = next
  emit('seek', next)
}
function seekFromPointer(clientX: number) {
  const el = root.value
  if (!el || props.trail.length === 0) return
  const rect = el.getBoundingClientRect()
  const usable = Math.max(1, rect.width - 24)
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left - 12) / usable))
  seek(Math.round(ratio * last.value))
}
let dragging = false
function onPointerDown(e: PointerEvent) {
  if (e.button > 0 || !props.trail.length) return
  dragging = true
  try {
    root.value?.setPointerCapture(e.pointerId)
  } catch {}
  seekFromPointer(e.clientX)
}
function onPointerMove(e: PointerEvent) {
  if (dragging) seekFromPointer(e.clientX)
}
function onPointerUp() {
  dragging = false
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
    e.preventDefault()
    seek(active.value - 1)
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
    e.preventDefault()
    seek(active.value + 1)
  } else if (e.key === 'Home') {
    e.preventDefault()
    seek(0)
  } else if (e.key === 'End') {
    e.preventDefault()
    seek(last.value)
  }
}
</script>

<template>
  <div
    ref="root"
    role="slider"
    tabindex="0"
    :aria-label="label ?? labels.trail"
    :aria-valuemin="0"
    :aria-valuemax="last"
    :aria-valuenow="active"
    :aria-valuetext="valueText"
    :class="
      cn(
        'focus-ring relative h-8 w-full touch-none cursor-ew-resize rounded-[var(--radius-md)] outline-none select-none',
        props.class,
      )
    "
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @keydown="onKeydown"
  >
    <span class="pointer-events-none absolute top-1/2 right-3 left-3 h-px -translate-y-1/2 bg-border" aria-hidden="true" />
    <span
      class="pointer-events-none absolute top-1/2 left-3 h-[2px] -translate-y-1/2 bg-[var(--spatial-map-trail,var(--color-accent))]"
      :style="{ width: progress }"
      aria-hidden="true"
    />
    <span
      v-for="(id, index) in trail"
      :key="`${id}-${index}`"
      class="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
      :class="index === active ? 'size-2.5 bg-[var(--spatial-map-trail,var(--color-accent))]' : 'size-1.5 bg-fg-faint'"
      :style="{ left: position(index) }"
      :title="titles?.[id]"
      aria-hidden="true"
    />
  </div>
</template>
