<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, type HTMLAttributes } from 'vue'
import { ArrowUpRight, ChevronDown, ChevronRight, X } from '@lucide/vue'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import Button from '../button/Button.vue'
import type { MindMapArea, MindMapNode, MindMapRelation } from './mind-map.types'

/**
 * The session as a mind map: the topic in the centre, its areas around it, and each area's leaves
 * (views seen and ghosts not made yet). Press an area to fold or unfold it. Relations between
 * leaves stay hidden until a leaf is selected; then only that leaf's relations are drawn, one
 * part at a time. Press a leaf to select it and open it from the bar below (or double-click it);
 * Shift-click two leaves to compare them. Long names wrap, many nodes scroll, and narrow screens
 * stack the areas in one column. No shadows, no blur, no coloured side stripes.
 */
const props = withDefaults(
  defineProps<{
    topic: string
    areas: MindMapArea[]
    relations?: MindMapRelation[]
    /** What the map is, for screen readers. */
    label?: string
    /** Label of the button that opens the selected leaf. */
    openLabel?: string
    class?: HTMLAttributes['class']
  }>(),
  { relations: () => [] },
)

const emit = defineEmits<{
  open: [id: string]
  compare: [pair: [string, string]]
  hover: [id: string | null]
}>()

const labels = useLabels()
const scroller = useTemplateRef<HTMLElement>('scroller')
const canvas = useTemplateRef<HTMLElement>('canvas')
const folded = ref<Set<string>>(new Set())
const selectedId = ref<string | null>(null)
const compareIds = ref<string[]>([])
const nodeEls = new Map<string, HTMLElement>()
const lines = ref<Array<{ key: string; path: string; x: number; y: number; label: string }>>([])
let observer: ResizeObserver | undefined

const allNodes = computed(() => {
  const map = new Map<string, MindMapNode>()
  for (const area of props.areas) for (const node of area.nodes) map.set(node.id, node)
  return map
})

const selectedNode = computed(() => (selectedId.value ? allNodes.value.get(selectedId.value) ?? null : null))

const leftAreas = computed(() => props.areas.slice(0, Math.ceil(props.areas.length / 2)))
const rightAreas = computed(() => props.areas.slice(Math.ceil(props.areas.length / 2)))
const columns = computed(() => [leftAreas.value, rightAreas.value])

const visibleRelations = computed(() => {
  const id = selectedId.value
  if (!id) return []
  const out: Array<{ other: MindMapNode; label: string; key: string }> = []
  for (const relation of props.relations) {
    if (relation.from !== id && relation.to !== id) continue
    const otherId: string = relation.from === id ? relation.to : relation.from
    if (!otherId || otherId === id) continue
    const other = allNodes.value.get(otherId)
    if (!other) continue
    if (!nodeEls.has(otherId)) continue
    out.push({ other, label: relation.label || '', key: `${relation.from}|${relation.to}` })
  }
  return out
})

function setNodeEl(id: string, el: unknown) {
  if (el instanceof HTMLElement) nodeEls.set(id, el)
  else nodeEls.delete(id)
}

function toggleArea(area: MindMapArea) {
  const next = new Set(folded.value)
  if (next.has(area.id)) next.delete(area.id)
  else {
    next.add(area.id)
    if (selectedId.value && area.nodes.some((node) => node.id === selectedId.value)) selectedId.value = null
  }
  folded.value = next
}

function selectNode(event: MouseEvent, node: MindMapNode) {
  if (event.shiftKey || event.metaKey || event.ctrlKey) {
    const next = compareIds.value.includes(node.id)
      ? compareIds.value.filter((id) => id !== node.id)
      : [...compareIds.value, node.id].slice(-2)
    compareIds.value = next
    if (next.length === 2) emit('compare', [next[0]!, next[1]!])
    return
  }
  compareIds.value = []
  selectedId.value = selectedId.value === node.id ? null : node.id
}

function openNode(node: MindMapNode | null) {
  if (node) emit('open', node.id)
}

function onHover(node: MindMapNode, event: PointerEvent | FocusEvent) {
  if ('pointerType' in event && event.pointerType === 'touch') return
  emit('hover', node.id)
}
function onLeave() {
  emit('hover', null)
}

function measure() {
  const root = canvas.value
  const id = selectedId.value
  if (!root || !id) {
    lines.value = []
    return
  }
  const rootRect = root.getBoundingClientRect()
  const fromEl = nodeEls.get(id)
  if (!fromEl || !fromEl.isConnected) {
    lines.value = []
    return
  }
  const fromRect = fromEl.getBoundingClientRect()
  const a = {
    x: fromRect.left - rootRect.left + fromRect.width / 2,
    y: fromRect.top - rootRect.top + fromRect.height / 2,
  }
  const next: Array<{ key: string; path: string; x: number; y: number; label: string }> = []
  for (const relation of visibleRelations.value) {
    const toEl = nodeEls.get(relation.other.id)
    if (!toEl || !toEl.isConnected) continue
    const toRect = toEl.getBoundingClientRect()
    const b = {
      x: toRect.left - rootRect.left + toRect.width / 2,
      y: toRect.top - rootRect.top + toRect.height / 2,
    }
    const sameSide = Math.abs(a.x - b.x) < 28
    const mx = (a.x + b.x) / 2
    const my = (a.y + b.y) / 2
    const qx = sameSide ? mx + (mx < root.clientWidth / 2 ? -84 : 84) : mx
    const qy = sameSide ? my : my + (my < root.clientHeight / 2 ? -64 : 64)
    const labelX = 0.25 * a.x + 0.5 * qx + 0.25 * b.x
    const labelY = 0.25 * a.y + 0.5 * qy + 0.25 * b.y
    next.push({
      key: `${relation.key}|${id}`,
      path: `M ${a.x} ${a.y} Q ${qx} ${qy} ${b.x} ${b.y}`,
      x: labelX,
      y: labelY,
      label: relation.label,
    })
  }
  lines.value = next
}

watch(
  [selectedId, folded, () => props.areas, () => props.relations],
  async () => {
    await nextTick()
    measure()
  },
  { deep: true },
)

onMounted(() => {
  observer = new ResizeObserver(() => measure())
  if (canvas.value) observer.observe(canvas.value)
  if (scroller.value) observer.observe(scroller.value)
  measure()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <div
    :class="cn('flex h-full min-h-0 w-full flex-col bg-bg', props.class)"
    :aria-label="label ?? labels.mindMap"
    role="region"
  >
    <div ref="scroller" class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
      <div ref="canvas" class="relative mx-auto flex w-full max-w-6xl flex-col gap-5">
        <svg
          v-if="lines.length"
          class="pointer-events-none absolute inset-0 z-20 size-full overflow-visible"
          aria-hidden="true"
        >
          <path
            v-for="line in lines"
            :key="line.key"
            :d="line.path"
            fill="none"
            :stroke="'var(--mind-map-relation, var(--spatial-map-trail, var(--color-warning)))'"
            stroke-width="2"
            stroke-dasharray="5 5"
            stroke-linecap="round"
          />
          <g v-for="line in lines" :key="`label-${line.key}`" :transform="`translate(${line.x} ${line.y})`">
            <rect
              :x="-(Math.max(36, line.label.length * 6.5 + 18) / 2)"
              y="-12"
              :width="Math.max(36, line.label.length * 6.5 + 18)"
              height="24"
              rx="12"
              fill="var(--color-bg)"
              stroke="var(--color-border)"
              stroke-width="1"
            />
            <text
              y="4"
              text-anchor="middle"
              font-size="11"
              fill="var(--color-fg-secondary)"
              class="font-sans"
            >
              {{ line.label }}
            </text>
          </g>
        </svg>

        <div class="relative z-10 grid gap-6 min-[900px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div class="flex justify-center min-[900px]:col-start-2 min-[900px]:row-start-1">
            <div
              class="sticky top-2 max-w-[18rem] rounded-[var(--radius-xl)] border border-border-strong bg-surface-raised px-4 py-3 text-center text-title font-semibold break-words text-fg"
            >
              {{ topic }}
            </div>
          </div>

          <div
            v-for="(column, columnIndex) in columns"
            :key="columnIndex"
            class="flex min-w-0 flex-col gap-5"
            :class="
              columnIndex === 0
                ? 'min-[900px]:col-start-1 min-[900px]:row-start-1 min-[900px]:items-end'
                : 'min-[900px]:col-start-3 min-[900px]:row-start-1 min-[900px]:items-start'
            "
          >
            <section
              v-for="area in column"
              :key="area.id"
              class="flex min-w-0 max-w-full flex-col gap-2"
              :class="columnIndex === 0 ? 'min-[900px]:items-end' : 'min-[900px]:items-start'"
            >
              <button
                type="button"
                class="focus-ring inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-bg-muted px-3 py-1.5 text-left text-label font-medium text-fg transition-colors hover:bg-bg-inset"
                :class="folded.has(area.id) && 'text-fg-muted'"
                :aria-expanded="!folded.has(area.id)"
                :aria-label="area.title"
                @click="toggleArea(area)"
              >
                <component
                  :is="area.icon"
                  v-if="area.icon"
                  class="size-4 shrink-0"
                  :stroke-width="1.6"
                  aria-hidden="true"
                />
                <span class="min-w-0 whitespace-normal break-words">{{ area.title }}</span>
                <span class="shrink-0 text-meta tabular-nums text-fg-muted">{{ area.nodes.length }}</span>
                <ChevronDown v-if="!folded.has(area.id)" class="size-3.5 shrink-0" aria-hidden="true" />
                <ChevronRight v-else class="size-3.5 shrink-0" aria-hidden="true" />
              </button>

              <div
                v-if="!folded.has(area.id) && area.nodes.length"
                class="flex min-w-0 flex-col gap-1.5"
                :class="columnIndex === 0 ? 'min-[900px]:items-end' : 'min-[900px]:items-start'"
              >
                <button
                  v-for="node in area.nodes"
                  :key="node.id"
                  :ref="(el) => setNodeEl(node.id, el)"
                  type="button"
                  :data-node-id="node.id"
                  :aria-pressed="selectedId === node.id"
                  :title="node.summary || node.title"
                  class="focus-ring group flex max-w-[17rem] min-w-0 items-start gap-2 rounded-[var(--radius-lg)] border border-border bg-surface-raised px-3 py-2 text-left text-label text-fg transition-colors hover:border-border-strong hover:bg-bg-subtle"
                  :class="[
                    node.ghost && 'border-dashed bg-bg text-fg-muted',
                    node.known && 'opacity-55',
                    node.current && 'border-2 border-fg-secondary',
                    selectedId === node.id && 'outline-2 outline-offset-2 outline-fg',
                  ]"
                  @click="selectNode($event, node)"
                  @dblclick="openNode(node)"
                  @pointerenter="onHover(node, $event)"
                  @pointerleave="onLeave()"
                  @focus="onHover(node, $event)"
                  @blur="onLeave()"
                >
                  <span class="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-bg-muted text-fg-secondary">
                    <component
                      :is="node.icon"
                      v-if="node.icon"
                      class="size-3.5"
                      :stroke-width="1.6"
                      aria-hidden="true"
                    />
                    <span v-else class="size-1.5 rounded-full bg-fg-muted" aria-hidden="true" />
                  </span>
                  <span class="min-w-0 flex-1 whitespace-normal break-words leading-snug">{{ node.title }}</span>
                  <span
                    v-if="node.trail"
                    class="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full text-[10px] font-semibold tabular-nums text-[#1a1200]"
                    :style="{ background: 'var(--mind-map-trail, var(--spatial-map-trail, var(--color-warning)))' }"
                  >
                    {{ node.trail }}
                  </span>
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="selectedNode"
      class="flex shrink-0 flex-wrap items-center gap-3 border-t border-border bg-bg px-4 py-3 sm:px-6"
    >
      <div class="min-w-0 flex-1">
        <p class="m-0 break-words text-label font-medium text-fg">{{ selectedNode.title }}</p>
        <p v-if="selectedNode.summary" class="m-0 line-clamp-2 text-meta text-fg-muted">{{ selectedNode.summary }}</p>
      </div>
      <Button
        size="sm"
        variant="solid"
        :icon="ArrowUpRight"
        @click="openNode(selectedNode)"
      >
        {{ openLabel ?? labels.mindMapOpen }}
      </Button>
      <Button
        size="icon"
        variant="ghost"
        class="size-8"
        :icon="X"
        :aria-label="labels.close"
        :title="labels.close"
        @click="selectedId = null"
      />
    </div>
  </div>
</template>
