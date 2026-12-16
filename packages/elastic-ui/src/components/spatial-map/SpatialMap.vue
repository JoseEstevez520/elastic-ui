<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useId, useTemplateRef, watch, type HTMLAttributes } from 'vue'
import { cn } from '../../utils/cn'
import { useLabels } from '../../utils/labels'
import { prefersReducedMotion } from '../../utils/motion'
import { FitIcon, MinusIcon, PlusIcon } from '../../icons/internal'
import Button from '../button/Button.vue'
import { curveBetween, layoutSpatialMap } from './spatial-map.layout'
import {
  spatialEdgeStyles,
  spatialNodeCardVariants,
  spatialNodeLabelVariants,
  spatialNodeTileVariants,
  type EdgeStyle,
} from './spatial-map.variants'
import type { SpatialEdge, SpatialNode, SpatialPoint, SpatialRegion } from './spatial-map.types'

/**
 * A zoomable map of an exploration session: soft tonal regions somewhere out there, some still
 * under fog, with the views seen so far placed inside them, typed edges between them, ghosts for
 * what is near but not made yet, and the trail as a numbered path. Zooming out shows region names
 * and dots; coming closer brings each node's icon and name, and nearer still lets the `node` slot
 * draw it as a mini card. Drag to pan, wheel, pinch, `+`/`-`/`0`, the arrow keys or the corner
 * buttons to zoom and fit. Shift-click two nodes to compare them.
 */
const props = defineProps<{
  regions: SpatialRegion[]
  nodes: SpatialNode[]
  edges: SpatialEdge[]
  /** Ids of the views visited, in order: the numbered path across the map. */
  trail: string[]
  focus?: string
  /** What the map is, for screen readers. */
  label?: string
  class?: HTMLAttributes['class']
}>()

const emit = defineEmits<{
  open: [id: string]
  openGhost: [id: string]
  compare: [pair: [string, string]]
  /** The node under the pointer or keyboard focus, or `null` when it leaves. */
  hover: [id: string | null]
}>()

defineSlots<{
  node?: (props: { node: SpatialNode }) => unknown
}>()

const labels = useLabels()
const stage = useTemplateRef<HTMLElement>('stage')
const blurId = `spatial-map-blur-${useId()}`

const MIN_ZOOM = 0.2
const MAX_ZOOM = 3.5

const layout = computed(() => layoutSpatialMap(props.regions, props.nodes))
const regionById = computed(() => new Map(props.regions.map((region) => [region.id, region])))
const seenRegions = computed(() => {
  const seen = new Set<string>()
  for (const node of props.nodes) if (!node.ghost) seen.add(node.region)
  return seen
})
const regionViews = computed(() =>
  layout.value.regions.map((placement) => {
    const region = regionById.value.get(placement.id)!
    return { ...placement, region, seen: seenRegions.value.has(placement.id) }
  }),
)

const selected = ref<string[]>([])
const hoveredEdge = ref<string | null>(null)
const hoveredNode = ref<string | null>(null)

function setHovered(id: string | null) {
  if (hoveredNode.value === id) return
  hoveredNode.value = id
  emit('hover', id)
}
function onNodePointerEnter(node: SpatialNode, e: PointerEvent) {
  if (e.pointerType === 'touch') return
  setHovered(node.id)
}
function onNodePointerLeave(node: SpatialNode, e: PointerEvent) {
  if (e.pointerType === 'touch') return
  if (hoveredNode.value === node.id) setHovered(null)
}
function onNodeFocus(node: SpatialNode) {
  setHovered(node.id)
}
function onNodeBlur(node: SpatialNode) {
  if (hoveredNode.value === node.id) setHovered(null)
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)
const trailPairs = computed(() => {
  const pairs = new Set<string>()
  for (let i = 1; i < props.trail.length; i++) pairs.add(pairKey(props.trail[i - 1]!, props.trail[i]!))
  return pairs
})
// One curve per pair of points, shared by every edge and trail segment over it, so they never diverge.
const curves = computed(() => {
  const positions = layout.value.positions
  const result = new Map<string, ReturnType<typeof curveBetween>>()
  const add = (a: string, b: string) => {
    if (a === b || !positions.has(a) || !positions.has(b)) return
    const key = pairKey(a, b)
    if (result.has(key)) return
    const first = a < b ? a : b
    const second = a < b ? b : a
    result.set(key, curveBetween(positions.get(first)!, positions.get(second)!, result.size))
  }
  for (const edge of props.edges) add(edge.from, edge.to)
  for (let i = 1; i < props.trail.length; i++) add(props.trail[i - 1]!, props.trail[i]!)
  return result
})

const nodeViews = computed(() =>
  props.nodes.map((node) => {
    const point = layout.value.positions.get(node.id) ?? { x: 0, y: 0 }
    return {
      node,
      x: point.x,
      y: point.y,
      current: props.focus ? node.id === props.focus : node.current === true,
      selected: selected.value.includes(node.id),
      regionTitle: regionById.value.get(node.region)?.title ?? node.region,
      markerOpacity: node.ghost ? 0.68 : node.known ? 0.45 : 1,
      cardOpacity: node.ghost ? 0.85 : node.known ? 0.45 : 1,
      dotOpacity: node.known ? 0.45 : 1,
    }
  }),
)

interface EdgeView {
  uid: string
  edge: SpatialEdge
  d: string
  mid: SpatialPoint
  style: EdgeStyle
  onTrail: boolean
}

const edgeViews = computed(() => {
  const positions = layout.value.positions
  const views: EdgeView[] = []
  props.edges.forEach((edge, index) => {
    if (!positions.has(edge.from) || !positions.has(edge.to)) return
    const curve = curves.value.get(pairKey(edge.from, edge.to))
    if (!curve) return
    views.push({
      uid: `${edge.from}|${edge.to}|${edge.kind}|${index}`,
      edge,
      d: curve.d,
      mid: curve.midpoint,
      style: spatialEdgeStyles[edge.kind] ?? spatialEdgeStyles.deeper!,
      onTrail: trailPairs.value.has(pairKey(edge.from, edge.to)),
    })
  })
  return views
})
const drawnEdges = computed(() => edgeViews.value.filter((edge) => !edge.onTrail))
const labeledEdges = computed(() => edgeViews.value.filter((edge) => edge.edge.label))
const visibleEdgeLabels = computed(() => {
  const node = hoveredNode.value
  return labeledEdges.value.filter(
    (edge) =>
      edge.uid === hoveredEdge.value || (node !== null && (edge.edge.from === node || edge.edge.to === node)),
  )
})

const trailSegments = computed(() => {
  const positions = layout.value.positions
  const segments: { key: string; d: string }[] = []
  for (let i = 1; i < props.trail.length; i++) {
    const from = positions.get(props.trail[i - 1]!)
    const to = positions.get(props.trail[i]!)
    if (!from || !to || (from.x === to.x && from.y === to.y)) continue
    const curve = curves.value.get(pairKey(props.trail[i - 1]!, props.trail[i]!))
    if (!curve) continue
    segments.push({ key: `${i}-${props.trail[i]}`, d: curve.d })
  }
  return segments
})

// The camera and the zoom level it implies.
const camera = reactive({ x: 0, y: 0, k: 1 })
const size = reactive({ w: 0, h: 0 })
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1)
  return t * t * (3 - 2 * t)
}
const dotOpacity = computed(() => 1 - smoothstep(0.5, 0.66, camera.k))
const markerOpacity = computed(() => smoothstep(0.54, 0.68, camera.k) * (1 - smoothstep(0.9, 1, camera.k)))
const cardOpacity = computed(() => smoothstep(0.9, 1, camera.k))
const labelOpacity = computed(() => 1 - smoothstep(0.54, 0.68, camera.k))
const inv = computed(() => 1 / camera.k)
// Trail numbers stay one screen size at every zoom: readable, never towering over the map.
const badgeScale = computed(() => inv.value)
const level = computed<'far' | 'mid' | 'near'>(() =>
  camera.k < 0.62 ? 'far' : camera.k < 0.96 ? 'mid' : 'near',
)

const trailBadges = computed(() => {
  const positions = layout.value.positions
  const occurrences = new Map<string, number>()
  const badges: { key: string; x: number; y: number; dx: number; dy: number; seq: number }[] = []
  const k = camera.k
  props.trail.forEach((id, index) => {
    const point = positions.get(id)
    if (!point) return
    const occurrence = occurrences.get(id) ?? 0
    occurrences.set(id, occurrence + 1)
    // Park the badge just outside the node's top-left corner at its current zoom level:
    // the dot far away, the tile at mid zoom, the whole mini card up close.
    let offsetX: number
    let offsetY: number
    if (level.value === 'near') {
      offsetX = 110 * k + 15
      offsetY = 81 * k + 15
    } else if (level.value === 'mid') {
      offsetX = 28 * k + 14
      offsetY = 28 * k + 14
    } else {
      offsetX = 5 * k + 14
      offsetY = 5 * k + 14
    }
    offsetX += (occurrence % 3) * 22
    offsetY += Math.floor(occurrence / 3) * 22
    badges.push({
      key: `${id}-${index}`,
      x: point.x,
      y: point.y,
      dx: -offsetX,
      dy: -offsetY,
      seq: index + 1,
    })
  })
  return badges
})
const worldStyle = computed(() => ({
  transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.k})`,
  '--sm-dot': dotOpacity.value.toFixed(4),
  '--sm-mk': markerOpacity.value.toFixed(4),
  '--sm-cd': cardOpacity.value.toFixed(4),
  '--sm-cl': labelOpacity.value.toFixed(4),
  '--sm-inv': inv.value.toFixed(4),
}))

interface Camera {
  x: number
  y: number
  k: number
}

let frame = 0
let observer: ResizeObserver | undefined
let measured = false
let interacted = false

function cancelAnimation() {
  if (frame) {
    cancelAnimationFrame(frame)
    frame = 0
  }
}
function setCamera(target: Camera) {
  camera.x = target.x
  camera.y = target.y
  camera.k = target.k
}
function animateTo(target: Camera, duration: number) {
  cancelAnimation()
  if (prefersReducedMotion() || duration <= 0) {
    setCamera(target)
    return
  }
  const from: Camera = { x: camera.x, y: camera.y, k: camera.k }
  const start = performance.now()
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / duration)
    const eased = 1 - Math.pow(1 - t, 3)
    camera.x = from.x + (target.x - from.x) * eased
    camera.y = from.y + (target.y - from.y) * eased
    camera.k = from.k + (target.k - from.k) * eased
    if (t < 1) frame = requestAnimationFrame(step)
    else {
      frame = 0
      setCamera(target)
    }
  }
  frame = requestAnimationFrame(step)
}
function fitTarget(): Camera | null {
  if (!size.w || !size.h) return null
  const bounds = layout.value.bounds
  const pad = 56
  const width = Math.max(1, bounds.x1 - bounds.x0)
  const height = Math.max(1, bounds.y1 - bounds.y0)
  const k = clamp(Math.min((size.w - pad * 2) / width, (size.h - pad * 2) / height), MIN_ZOOM, 1.3)
  return {
    k,
    x: (size.w - width * k) / 2 - bounds.x0 * k,
    y: (size.h - height * k) / 2 - bounds.y0 * k,
  }
}
function fit(animated = true) {
  const target = fitTarget()
  if (target) animateTo(target, animated ? 420 : 0)
}
function fitView() {
  interacted = true
  fit(true)
}
function settleOnMount() {
  const target = fitTarget()
  if (!target) return
  if (prefersReducedMotion()) {
    setCamera(target)
    return
  }
  const bounds = layout.value.bounds
  const cx = (bounds.x0 + bounds.x1) / 2
  const cy = (bounds.y0 + bounds.y1) / 2
  const startK = target.k * 0.86
  setCamera({ k: startK, x: size.w / 2 - cx * startK, y: size.h / 2 - cy * startK })
  animateTo(target, 520)
}
function measure() {
  const el = stage.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const w = Math.round(rect.width)
  const h = Math.round(rect.height)
  if (!w || !h) return
  if (measured && size.w === w && size.h === h) return
  size.w = w
  size.h = h
  if (!measured) {
    measured = true
    settleOnMount()
  } else if (!interacted) {
    fit(false)
  }
}
function zoomAt(mx: number, my: number, factor: number) {
  cancelAnimation()
  const nextK = clamp(camera.k * factor, MIN_ZOOM, MAX_ZOOM)
  const ratio = nextK / camera.k
  camera.x = mx - (mx - camera.x) * ratio
  camera.y = my - (my - camera.y) * ratio
  camera.k = nextK
}
function zoomTarget(mx: number, my: number, factor: number): Camera {
  const k = clamp(camera.k * factor, MIN_ZOOM, MAX_ZOOM)
  const ratio = k / camera.k
  return { k, x: mx - (mx - camera.x) * ratio, y: my - (my - camera.y) * ratio }
}
function zoomBy(factor: number, animated = false) {
  if (!size.w || !size.h) return
  const mx = size.w / 2
  const my = size.h / 2
  if (animated) animateTo(zoomTarget(mx, my, factor), 220)
  else zoomAt(mx, my, factor)
}
function zoomIn() {
  interacted = true
  zoomBy(1.25, true)
}
function zoomOut() {
  interacted = true
  zoomBy(0.8, true)
}
function panBy(dx: number, dy: number) {
  interacted = true
  animateTo({ x: camera.x + dx, y: camera.y + dy, k: camera.k }, 180)
}
function flyToNode(id: string, targetScale?: number) {
  const point = layout.value.positions.get(id)
  if (!point || !size.w || !size.h) return
  interacted = true
  const k = clamp(targetScale ?? Math.max(camera.k, 1.05), MIN_ZOOM, MAX_ZOOM)
  animateTo({ k, x: size.w / 2 - point.x * k, y: size.h / 2 - point.y * k }, 460)
}

interface PointerInfo {
  x: number
  y: number
}
const pointers = new Map<number, PointerInfo>()
let panStart: { id: number; x: number; y: number; camX: number; camY: number } | null = null
let pinchStart: {
  ids: [number, number]
  dist: number
  midX: number
  midY: number
  camX: number
  camY: number
  k: number
} | null = null
let dragging = false

function onPointerDown(e: PointerEvent) {
  if (e.button > 0) return
  const target = e.target as Element | null
  if (target?.closest('button')) return
  cancelAnimation()
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (pointers.size === 1) {
    dragging = false
    pinchStart = null
    panStart = { id: e.pointerId, x: e.clientX, y: e.clientY, camX: camera.x, camY: camera.y }
  } else if (pointers.size === 2) {
    const entries = [...pointers.entries()]
    const a = entries[0]!
    const b = entries[1]!
    pinchStart = {
      ids: [a[0], b[0]],
      dist: Math.max(1, Math.hypot(a[1].x - b[1].x, a[1].y - b[1].y)),
      midX: (a[1].x + b[1].x) / 2,
      midY: (a[1].y + b[1].y) / 2,
      camX: camera.x,
      camY: camera.y,
      k: camera.k,
    }
    panStart = null
    dragging = false
    interacted = true
    for (const id of pinchStart.ids) {
      try {
        stage.value?.setPointerCapture(id)
      } catch {}
    }
  }
}
function onPointerMove(e: PointerEvent) {
  const pointer = pointers.get(e.pointerId)
  if (!pointer) return
  pointer.x = e.clientX
  pointer.y = e.clientY
  if (pinchStart && (e.pointerId === pinchStart.ids[0] || e.pointerId === pinchStart.ids[1])) {
    const a = pointers.get(pinchStart.ids[0])
    const b = pointers.get(pinchStart.ids[1])
    const rect = stage.value?.getBoundingClientRect()
    if (!a || !b || !rect) return
    const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
    const midX = (a.x + b.x) / 2
    const midY = (a.y + b.y) / 2
    const k = clamp(pinchStart.k * (dist / pinchStart.dist), MIN_ZOOM, MAX_ZOOM)
    const worldX = (pinchStart.midX - rect.left - pinchStart.camX) / pinchStart.k
    const worldY = (pinchStart.midY - rect.top - pinchStart.camY) / pinchStart.k
    camera.k = k
    camera.x = midX - rect.left - worldX * k
    camera.y = midY - rect.top - worldY * k
    return
  }
  if (panStart && panStart.id === e.pointerId) {
    const dx = e.clientX - panStart.x
    const dy = e.clientY - panStart.y
    if (!dragging) {
      if (Math.hypot(dx, dy) < 4) return
      dragging = true
      interacted = true
      try {
        stage.value?.setPointerCapture(e.pointerId)
      } catch {}
    }
    camera.x = panStart.camX + dx
    camera.y = panStart.camY + dy
  }
}
function onPointerUp(e: PointerEvent) {
  const wasPan = panStart?.id === e.pointerId
  pointers.delete(e.pointerId)
  if (pinchStart) {
    if (pointers.size === 1) {
      const entry = [...pointers.entries()][0]!
      panStart = { id: entry[0], x: entry[1].x, y: entry[1].y, camX: camera.x, camY: camera.y }
      pinchStart = null
      dragging = false
    } else if (pointers.size === 0) {
      pinchStart = null
    }
  }
  if (wasPan) {
    panStart = null
    dragging = false
  }
  if (!pointers.size) {
    panStart = null
    pinchStart = null
    dragging = false
  }
}
function onWheel(e: WheelEvent) {
  const el = stage.value
  if (!el || !size.w || !size.h) return
  cancelAnimation()
  interacted = true
  const rect = el.getBoundingClientRect()
  const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0018))
  zoomAt(e.clientX - rect.left, e.clientY - rect.top, factor)
}
function onKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
  if (e.key === '+' || e.key === '=') {
    e.preventDefault()
    zoomIn()
  } else if (e.key === '-' || e.key === '_') {
    e.preventDefault()
    zoomOut()
  } else if (e.key === '0') {
    e.preventDefault()
    fitView()
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    panBy(72, 0)
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    panBy(-72, 0)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    panBy(0, 72)
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    panBy(0, -72)
  } else if (e.key === 'Escape' && selected.value.length) {
    selected.value = []
  }
}
function onNodeClick(node: SpatialNode, e: MouseEvent) {
  if (node.ghost) {
    emit('openGhost', node.id)
    return
  }
  if (e.shiftKey) {
    if (selected.value.includes(node.id)) selected.value = selected.value.filter((id) => id !== node.id)
    else if (selected.value.length === 0) selected.value = [node.id]
    else {
      const first = selected.value[0]!
      selected.value = []
      emit('compare', [first, node.id])
    }
    return
  }
  selected.value = []
  flyToNode(node.id)
  emit('open', node.id)
}

const labelWidth = (text: string) => Math.max(44, text.length * 6.4 + 20)

watch(
  () => props.focus,
  (id) => {
    if (id && measured) flyToNode(id)
  },
)

onMounted(() => {
  measure()
  observer = new ResizeObserver(measure)
  if (stage.value) observer.observe(stage.value)
})
onBeforeUnmount(() => {
  cancelAnimation()
  observer?.disconnect()
  observer = undefined
})

defineExpose({
  focusNode: (id: string, scale?: number) => flyToNode(id, scale),
  fit: () => fitView(),
})
</script>

<template>
  <div
    ref="stage"
    role="region"
    :aria-label="label ?? labels.spatialMap"
    tabindex="0"
    :class="
      cn(
        'focus-ring-inset relative h-[32rem] w-full touch-none overflow-hidden rounded-[var(--spatial-map-radius,var(--radius-2xl))] bg-bg outline-none select-none',
        props.class,
      )
    "
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
    @wheel.prevent="onWheel"
    @keydown="onKeydown"
  >
    <div class="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" :style="worldStyle">
      <svg class="pointer-events-none absolute top-0 left-0 size-px overflow-visible" aria-hidden="true">
        <defs>
          <filter :id="blurId" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur :stdDeviation="32" />
          </filter>
        </defs>
        <ellipse
          v-for="(region, index) in regionViews"
          :key="`blob-${region.id}`"
          :cx="region.cx"
          :cy="region.cy"
          :rx="region.rx"
          :ry="region.ry"
          :fill="index % 2 ? 'var(--color-bg-inset)' : 'var(--color-bg-muted)'"
          :filter="`url(#${blurId})`"
          class="transition-opacity duration-500 ease-soft motion-reduce:transition-none"
          :style="{ opacity: region.seen ? 0.9 : 0.34 }"
        />
      </svg>

      <div
        v-for="region in regionViews"
        :key="`label-${region.id}`"
        class="pointer-events-none absolute flex items-center gap-1.5 text-title whitespace-nowrap text-fg-muted"
        :style="{
          left: `${region.labelX}px`,
          top: `${region.labelY}px`,
          opacity: labelOpacity,
          transform: `translate(-50%, -50%) scale(${inv})`,
        }"
      >
        <component
          :is="region.region.icon"
          v-if="region.region.icon"
          class="size-[1.05em]"
          :stroke-width="1.5"
          aria-hidden="true"
        />
        <span
          class="transition-opacity duration-500 ease-soft motion-reduce:transition-none"
          :style="{ opacity: region.seen ? 1 : 0.45 }"
        >
          {{ region.region.title }}
        </span>
      </div>

      <svg class="pointer-events-none absolute top-0 left-0 size-px overflow-visible" aria-hidden="true">
        <path
          v-for="edge in drawnEdges"
          :key="edge.uid"
          :d="edge.d"
          fill="none"
          :stroke="edge.style.stroke"
          :stroke-width="edge.style.width"
          :stroke-dasharray="edge.style.dash"
          :stroke-opacity="edge.style.opacity"
          stroke-linecap="round"
          vector-effect="non-scaling-stroke"
        />
      </svg>

      <svg class="absolute top-0 left-0 size-px overflow-visible">
        <path
          v-for="edge in labeledEdges"
          :key="`hit-${edge.uid}`"
          :d="edge.d"
          fill="none"
          stroke="transparent"
          stroke-width="16"
          tabindex="0"
          :aria-label="edge.edge.label"
          vector-effect="non-scaling-stroke"
          class="outline-none"
          style="cursor: pointer; pointer-events: stroke"
          @pointerenter="hoveredEdge = edge.uid"
          @pointerleave="hoveredEdge === edge.uid && (hoveredEdge = null)"
          @focus="hoveredEdge = edge.uid"
          @blur="hoveredEdge === edge.uid && (hoveredEdge = null)"
        >
          <title>{{ edge.edge.label }}</title>
        </path>
      </svg>

      <svg class="pointer-events-none absolute top-0 left-0 size-px overflow-visible" aria-hidden="true">
        <path
          v-for="segment in trailSegments"
          :key="segment.key"
          :d="segment.d"
          fill="none"
          stroke="var(--spatial-map-trail, var(--color-accent))"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-opacity="0.85"
          vector-effect="non-scaling-stroke"
        />
      </svg>

      <div class="pointer-events-none absolute top-0 left-0 size-0">
        <button
          v-for="item in nodeViews"
          :key="item.node.id"
          type="button"
          :aria-label="item.node.ghost ? `${item.node.title} · ${labels.ghost}` : item.node.title"
          :aria-current="item.current ? 'true' : undefined"
          :aria-pressed="item.selected"
          :data-node="item.node.id"
          :data-level="level"
          class="group pointer-events-auto absolute top-0 left-0 block size-0 cursor-pointer border-0 bg-transparent p-0 text-left outline-none"
          :style="{ transform: `translate(${item.x}px, ${item.y}px)` }"
          @click="onNodeClick(item.node, $event)"
          @pointerenter="onNodePointerEnter(item.node, $event)"
          @pointerleave="onNodePointerLeave(item.node, $event)"
          @focus="onNodeFocus(item.node)"
          @blur="onNodeBlur(item.node)"
        >
          <span
            aria-hidden="true"
            class="absolute top-0 left-0 block size-2.5 rounded-full group-focus-visible:ring-2 group-focus-visible:ring-accent group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-bg"
            :class="[
              level === 'far' ? '' : 'pointer-events-none',
              item.node.ghost ? 'border border-dashed border-fg-faint bg-bg' : 'bg-fg-muted',
              item.current ? 'ring-2 ring-fg-secondary' : '',
            ]"
            :style="{
              opacity: `calc(var(--sm-dot) * ${item.dotOpacity})`,
              transform: 'translate(-50%, -50%) scale(var(--sm-inv))',
            }"
          />

          <span
            class="absolute top-0 left-0 grid w-[170px] -translate-x-1/2 -translate-y-1/2 justify-items-center gap-1.5 text-center select-none"
            :class="level === 'mid' ? '' : 'pointer-events-none'"
            :style="{ opacity: `calc(var(--sm-mk) * ${item.markerOpacity})` }"
          >
            <span
              :class="
                cn(
                  spatialNodeTileVariants({
                    ghost: item.node.ghost,
                    current: item.current,
                    selected: item.selected,
                  }),
                )
              "
            >
              <component
                :is="item.node.icon"
                v-if="item.node.icon"
                class="size-6"
                :stroke-width="1.5"
                aria-hidden="true"
              />
              <span v-else class="size-2 rounded-full bg-fg-muted" aria-hidden="true" />
            </span>
            <span :class="cn(spatialNodeLabelVariants({ ghost: item.node.ghost }))">{{ item.node.title }}</span>
          </span>

          <span
            :class="
              cn(
                spatialNodeCardVariants({
                  ghost: item.node.ghost,
                  current: item.current,
                  selected: item.selected,
                }),
                'absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2',
                level === 'near' ? '' : 'pointer-events-none',
              )
            "
            :style="{ opacity: `calc(var(--sm-cd) * ${item.cardOpacity})` }"
          >
            <span v-if="item.node.ghost" class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-4 text-center text-fg-muted">
              <component
                :is="item.node.icon"
                v-if="item.node.icon"
                class="size-5 shrink-0 opacity-80"
                :stroke-width="1.5"
                aria-hidden="true"
              />
              <span class="max-w-full truncate text-meta font-medium opacity-80">{{ item.node.title }}</span>
            </span>
            <template v-else>
              <span class="absolute inset-x-0 top-0 z-10 flex h-8 items-center gap-1.5 overflow-hidden bg-surface-raised px-2.5 text-meta font-medium whitespace-nowrap text-fg">
                <span class="grid size-[18px] shrink-0 place-items-center rounded-[6px] bg-surface">
                  <component
                    :is="item.node.icon"
                    v-if="item.node.icon"
                    class="size-3"
                    :stroke-width="1.5"
                    aria-hidden="true"
                  />
                </span>
                <span class="min-w-0 flex-1 truncate">{{ item.node.title }}</span>
              </span>
              <span class="absolute inset-x-0 top-8 bottom-0 block overflow-hidden">
                <slot name="node" :node="item.node">
                  <span class="flex size-full flex-col gap-1 p-3">
                    <span class="text-ui text-fg-secondary">{{ item.regionTitle }}</span>
                  </span>
                </slot>
              </span>
            </template>
          </span>
        </button>
      </div>

      <svg class="pointer-events-none absolute top-0 left-0 size-px overflow-visible" aria-hidden="true">
        <g
          v-for="edge in visibleEdgeLabels"
          :key="`label-${edge.uid}`"
          :transform="`translate(${edge.mid.x} ${edge.mid.y}) scale(${inv})`"
        >
          <rect
            :x="-(labelWidth(edge.edge.label ?? '') / 2)"
            y="-11"
            :width="labelWidth(edge.edge.label ?? '')"
            height="22"
            rx="11"
            fill="var(--color-surface-raised)"
            stroke="var(--color-border)"
            stroke-width="1"
          />
          <text y="4" text-anchor="middle" font-size="12" fill="var(--color-fg-secondary)" class="font-sans">
            {{ edge.edge.label }}
          </text>
        </g>
        <g
          v-for="badge in trailBadges"
          :key="badge.key"
          :transform="`translate(${badge.x} ${badge.y}) scale(${badgeScale.toFixed(4)})`"
        >
          <circle
            :cx="badge.dx"
            :cy="badge.dy"
            r="9"
            fill="var(--spatial-map-trail, var(--color-accent))"
            stroke="var(--color-bg)"
            stroke-width="1.5"
          />
          <text
            :x="badge.dx"
            :y="badge.dy + 3.5"
            text-anchor="middle"
            font-size="10"
            font-weight="600"
            fill="var(--color-accent-fg)"
            class="font-sans"
          >
            {{ badge.seq }}
          </text>
        </g>
      </svg>
    </div>

    <div class="absolute right-3 bottom-3 z-10 flex flex-col gap-1.5" role="group" :aria-label="labels.spatialMap">
      <Button
        variant="ghost"
        size="icon"
        class="size-8 rounded-[var(--spatial-map-control-radius,var(--radius-md))] bg-surface-raised/85 text-fg-secondary outline outline-1 -outline-offset-1 outline-border hover:bg-surface-raised hover:text-fg"
        :aria-label="labels.zoomIn"
        @click="zoomIn"
      >
        <PlusIcon aria-hidden="true" class="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        class="size-8 rounded-[var(--spatial-map-control-radius,var(--radius-md))] bg-surface-raised/85 text-fg-secondary outline outline-1 -outline-offset-1 outline-border hover:bg-surface-raised hover:text-fg"
        :aria-label="labels.zoomOut"
        @click="zoomOut"
      >
        <MinusIcon aria-hidden="true" class="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        class="size-8 rounded-[var(--spatial-map-control-radius,var(--radius-md))] bg-surface-raised/85 text-fg-secondary outline outline-1 -outline-offset-1 outline-border hover:bg-surface-raised hover:text-fg"
        :aria-label="labels.fitView"
        @click="fitView"
      >
        <FitIcon aria-hidden="true" class="size-4" />
      </Button>
    </div>
  </div>
</template>
