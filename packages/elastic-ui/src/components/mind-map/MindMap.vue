<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, type HTMLAttributes } from 'vue'
import { ArrowUpRight, ChevronDown, ChevronRight, X } from '@lucide/vue'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import Button from '../button/Button.vue'
import type { MindMapArea, MindMapNode, MindMapRelation } from './mind-map.types'

/**
 * The session as a mind map: the topic in the centre, its areas on both sides joined to it by
 * curves, and each area's leaves (views seen and ghosts not made yet) joined to the area. Press an
 * area to fold or unfold it. Relations between leaves stay hidden until a leaf is selected; then
 * only that leaf's relations are drawn, behind the cards so they never cross text. Press a leaf to
 * select it and open it from the bar below (or double-click it); Shift-click two leaves to compare
 * them. Long names wrap, many nodes scroll, and narrow screens become a tree in one column where a
 * related leaf names its relation instead of drawing a line. No shadows, no blur, no coloured
 * side stripes.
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

/** Narrowest map width that still has room for two sides around the topic. */
const WIDE_FROM = 1080
/** How far a same-side relation bulges out beside its leaves. */
const BULGE = 44
/** Where the single rail of the narrow tree runs, from the left of the map. */
const RAIL = 14

type Line = { key: string; path: string }
type Pill = Line & { x: number; y: number; label: string }
type Box = { l: number; r: number; t: number; b: number; cx: number; cy: number }

const labels = useLabels()
const scroller = useTemplateRef<HTMLElement>('scroller')
const canvas = useTemplateRef<HTMLElement>('canvas')
const folded = ref<Set<string>>(new Set())
const selectedId = ref<string | null>(null)
const compareIds = ref<string[]>([])
const wide = ref(false)
const tall = ref(false)
const els = new Map<string, HTMLElement>()
const structure = ref<Line[]>([])
const relationLines = ref<Pill[]>([])
let observer: ResizeObserver | undefined
let frame = 0

const allNodes = computed(() => {
  const map = new Map<string, MindMapNode>()
  for (const area of props.areas) for (const node of area.nodes) map.set(node.id, node)
  return map
})

const areaOfNode = computed(() => {
  const map = new Map<string, string>()
  for (const area of props.areas) for (const node of area.nodes) map.set(node.id, area.id)
  return map
})

const selectedNode = computed(() => (selectedId.value ? allNodes.value.get(selectedId.value) ?? null : null))

const half = computed(() => Math.ceil(props.areas.length / 2))
const leftIds = computed(() => new Set(props.areas.slice(0, half.value).map((area) => area.id)))
const columns = computed<MindMapArea[][]>(() =>
  wide.value ? [props.areas.slice(0, half.value), props.areas.slice(half.value)] : [props.areas],
)

/** The selected leaf's relations whose other end is on screen (not inside a folded area). */
const visibleRelations = computed(() => {
  const id = selectedId.value
  if (!id) return []
  const out: Array<{ otherId: string; label: string; key: string }> = []
  for (const relation of props.relations) {
    if (relation.from !== id && relation.to !== id) continue
    const otherId: string = relation.from === id ? relation.to : relation.from
    if (!otherId || otherId === id) continue
    const areaId = areaOfNode.value.get(otherId)
    if (!areaId || folded.value.has(areaId)) continue
    out.push({ otherId, label: relation.label || '', key: `${relation.from}|${relation.to}` })
  }
  return out
})

/** On the narrow tree, a related leaf says how it relates instead of being joined by a line. */
const tags = computed(() => {
  const map = new Map<string, string>()
  for (const relation of visibleRelations.value) {
    const prev = map.get(relation.otherId)
    map.set(relation.otherId, prev && relation.label ? `${prev}, ${relation.label}` : prev || relation.label || '·')
  }
  return map
})

function setEl(key: string, el: unknown) {
  if (el instanceof HTMLElement) els.set(key, el)
  else els.delete(key)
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

function boxOf(el: HTMLElement | undefined, root: DOMRect): Box | null {
  if (!el || !el.isConnected) return null
  const r = el.getBoundingClientRect()
  const l = r.left - root.left
  const t = r.top - root.top
  return { l, r: l + r.width, t, b: t + r.height, cx: l + r.width / 2, cy: t + r.height / 2 }
}

/** A curve that leaves and arrives horizontally, like a branch. */
function branch(ax: number, ay: number, bx: number, by: number) {
  const mx = (ax + bx) / 2
  return `M ${ax} ${ay} C ${mx} ${ay} ${mx} ${by} ${bx} ${by}`
}

const bezier = (t: number, a: number, c: number, b: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t ** 2 * b
const cubic = (t: number, a: number, c1: number, c2: number, b: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * c1 + 3 * (1 - t) * t ** 2 * c2 + t ** 3 * b

function measureStructure(root: DOMRect) {
  const out: Line[] = []
  const topic = boxOf(els.get('topic'), root)
  if (!topic || !props.areas.length) return out
  if (wide.value) {
    for (const area of props.areas) {
      const a = boxOf(els.get(`a:${area.id}`), root)
      if (!a) continue
      const left = leftIds.value.has(area.id)
      out.push({
        key: `t|${area.id}`,
        path: left ? branch(topic.l, topic.cy, a.r, a.cy) : branch(topic.r, topic.cy, a.l, a.cy),
      })
      if (folded.value.has(area.id)) continue
      for (const node of area.nodes) {
        const n = boxOf(els.get(`n:${node.id}`), root)
        if (!n) continue
        out.push({
          key: `${area.id}|${node.id}`,
          path: left ? branch(a.l, a.cy, n.r, n.cy) : branch(a.r, a.cy, n.l, n.cy),
        })
      }
    }
    return out
  }
  const last = boxOf(els.get(`a:${props.areas[props.areas.length - 1]!.id}`), root)
  if (last) out.push({ key: 'rail', path: `M ${RAIL} ${topic.b} V ${last.cy}` })
  for (const area of props.areas) {
    if (folded.value.has(area.id) || !area.nodes.length) continue
    const a = boxOf(els.get(`a:${area.id}`), root)
    const tail = boxOf(els.get(`n:${area.nodes[area.nodes.length - 1]!.id}`), root)
    if (!a || !tail) continue
    out.push({ key: `rail|${area.id}`, path: `M ${RAIL} ${a.b} V ${tail.cy}` })
    for (const node of area.nodes) {
      const n = boxOf(els.get(`n:${node.id}`), root)
      if (n) out.push({ key: `${area.id}|${node.id}`, path: `M ${RAIL} ${n.cy} H ${n.l}` })
    }
  }
  return out
}

function measureRelations(root: DOMRect) {
  const id = selectedId.value
  if (!id || !wide.value) return []
  const from = boxOf(els.get(`n:${id}`), root)
  if (!from) return []
  const fromLeft = leftIds.value.has(areaOfNode.value.get(id) ?? '')
  const obstacles = [...els.values()]
    .map((el) => boxOf(el, root))
    .filter((box): box is Box => Boolean(box))
  const out: Pill[] = []
  for (const relation of visibleRelations.value) {
    const to = boxOf(els.get(`n:${relation.otherId}`), root)
    if (!to) continue
    const toLeft = leftIds.value.has(areaOfNode.value.get(relation.otherId) ?? '')
    const w = relation.label ? Math.max(36, relation.label.length * 6.5 + 18) : 0
    const free = (x: number, y: number) =>
      !obstacles.some(
        (box) => x + w / 2 + 2 > box.l && x - w / 2 - 2 < box.r && y + 14 > box.t && y - 14 < box.b,
      )
    let path: string
    let point: (t: number) => [number, number]
    if (fromLeft === toLeft) {
      const ax = fromLeft ? from.l : from.r
      const bx = fromLeft ? to.l : to.r
      const edge = fromLeft ? Math.min(ax, bx) : Math.max(ax, bx)
      const qx = edge + (fromLeft ? -2 : 2) * BULGE
      const qy = (from.cy + to.cy) / 2
      path = `M ${ax} ${from.cy} Q ${qx} ${qy} ${bx} ${to.cy}`
      point = (t) => [bezier(t, ax, qx, bx), bezier(t, from.cy, qy, to.cy)]
    } else {
      const ax = fromLeft ? from.r : from.l
      const bx = toLeft ? to.r : to.l
      const mx = (ax + bx) / 2
      path = `M ${ax} ${from.cy} C ${mx} ${from.cy} ${mx} ${to.cy} ${bx} ${to.cy}`
      point = (t) => [cubic(t, ax, mx, mx, bx), cubic(t, from.cy, from.cy, to.cy, to.cy)]
    }
    let [x, y] = point(0.5)
    if (w) {
      for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
        const [px, py] = point(t)
        if (free(px, py)) {
          ;[x, y] = [px, py]
          break
        }
      }
    }
    out.push({ key: `${relation.key}|${id}`, path, x, y, label: relation.label })
  }
  return out
}

function measure() {
  const root = canvas.value?.getBoundingClientRect()
  if (!root) return
  structure.value = measureStructure(root)
  relationLines.value = measureRelations(root)
}

function schedule() {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    measure()
  })
}

function sync() {
  const box = scroller.value
  if (!box) return
  const isWide = box.clientWidth >= WIDE_FROM
  if (isWide !== wide.value) {
    wide.value = isWide
    return
  }
  tall.value = isWide && (canvas.value?.offsetHeight ?? 0) > box.clientHeight * 1.25
  measure()
}

watch(
  [selectedId, folded, wide, tall, () => props.areas, () => props.relations, () => props.topic],
  async () => {
    await nextTick()
    sync()
  },
  { deep: true },
)

onMounted(() => {
  observer = new ResizeObserver(() => sync())
  if (canvas.value) observer.observe(canvas.value)
  if (scroller.value) observer.observe(scroller.value)
  sync()
})
onBeforeUnmount(() => {
  observer?.disconnect()
  if (frame) cancelAnimationFrame(frame)
})
</script>

<template>
  <div
    :class="cn('flex h-full min-h-0 w-full flex-col bg-bg', props.class)"
    :aria-label="label ?? labels.mindMap"
    role="region"
  >
    <div
      ref="scroller"
      class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
      @scroll.passive="tall && schedule()"
    >
      <div ref="canvas" class="relative mx-auto w-full max-w-[96rem]" :class="wide && 'px-24'">
        <svg class="pointer-events-none absolute inset-0 z-0 size-full overflow-visible" aria-hidden="true">
          <path
            v-for="line in structure"
            :key="line.key"
            :d="line.path"
            fill="none"
            stroke="var(--mind-map-line, var(--color-border-strong))"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path
            v-for="line in relationLines"
            :key="line.key"
            :d="line.path"
            fill="none"
            stroke="var(--mind-map-relation, var(--spatial-map-trail, var(--color-warning)))"
            stroke-width="2"
            stroke-dasharray="5 5"
            stroke-linecap="round"
          />
          <g
            v-for="line in relationLines"
            v-show="line.label"
            :key="`label-${line.key}`"
            :transform="`translate(${line.x} ${line.y})`"
          >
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
            <text y="4" text-anchor="middle" font-size="11" fill="var(--color-fg-secondary)" class="font-sans">
              {{ line.label }}
            </text>
          </g>
        </svg>

        <div
          class="relative z-10"
          :class="wide ? 'grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-14' : 'flex flex-col gap-5'"
        >
          <div
            :ref="(el) => setEl('topic', el)"
            class="max-w-[16rem] rounded-[var(--radius-xl)] border border-border-strong bg-surface-raised px-4 py-3 text-title font-semibold break-words text-fg"
            :class="
              wide
                ? ['col-start-2 row-start-1 text-center', tall ? 'sticky top-4 self-start' : 'self-center']
                : 'self-start'
            "
          >
            {{ topic }}
          </div>

          <div
            v-for="(column, columnIndex) in columns"
            :key="columnIndex"
            class="flex min-w-0 flex-col"
            :class="wide ? ['gap-6 row-start-1', columnIndex === 0 ? 'col-start-1' : 'col-start-3'] : 'gap-5'"
          >
            <section
              v-for="area in column"
              :key="area.id"
              class="flex min-w-0 max-w-full"
              :class="
                wide
                  ? ['items-center gap-12', columnIndex === 0 ? 'flex-row-reverse' : 'flex-row']
                  : 'flex-col items-start gap-2'
              "
            >
              <button
                :ref="(el) => setEl(`a:${area.id}`, el)"
                type="button"
                class="focus-ring inline-flex shrink-0 items-center gap-2 rounded-[var(--radius-xl)] border border-border bg-bg-muted px-3 py-1.5 text-left text-label font-medium text-fg transition-colors hover:bg-bg-inset"
                :class="[folded.has(area.id) && 'text-fg-muted', wide ? 'max-w-[14rem]' : 'max-w-full']"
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
                :class="wide ? (columnIndex === 0 ? 'items-end' : 'items-start') : 'ml-7 max-w-[calc(100%-1.75rem)] items-start'"
              >
                <button
                  v-for="node in area.nodes"
                  :key="node.id"
                  :ref="(el) => setEl(`n:${node.id}`, el)"
                  type="button"
                  :data-node-id="node.id"
                  :aria-pressed="selectedId === node.id"
                  :title="node.summary || node.title"
                  class="focus-ring group flex min-w-0 items-start gap-2 rounded-[var(--radius-lg)] border border-border bg-surface-raised px-3 py-2 text-left text-label text-fg transition-colors hover:border-border-strong hover:bg-bg-subtle"
                  :class="[
                    wide ? 'max-w-[16rem]' : 'max-w-full',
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
                  <span class="min-w-0 flex-1">
                    <span class="block whitespace-normal break-words leading-snug">{{ node.title }}</span>
                    <span
                      v-if="!wide && tags.has(node.id)"
                      class="mt-1 inline-block rounded-full border border-border bg-bg-muted px-2 py-0.5 text-meta text-fg-secondary"
                    >
                      {{ tags.get(node.id) }}
                    </span>
                  </span>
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
      <Button size="sm" variant="solid" :icon="ArrowUpRight" @click="openNode(selectedNode)">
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
