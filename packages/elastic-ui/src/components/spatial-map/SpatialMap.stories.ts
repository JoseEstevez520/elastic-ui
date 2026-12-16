import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import SpatialMap from './SpatialMap.vue'
import TrailScrubber from './TrailScrubber.vue'
import {
  NEUROSCIENCE_EDGES,
  NEUROSCIENCE_NODES,
  NEUROSCIENCE_REGIONS,
  NEUROSCIENCE_TITLES,
  NEUROSCIENCE_TRAIL,
} from './spatial-map.fixtures'
import type { SpatialEdge, SpatialNode } from './spatial-map.types'

const meta = {
  title: 'Content/SpatialMap',
  component: SpatialMap,
  args: {
    regions: NEUROSCIENCE_REGIONS,
    nodes: NEUROSCIENCE_NODES,
    edges: NEUROSCIENCE_EDGES,
    trail: NEUROSCIENCE_TRAIL,
    focus: 'memory',
  },
  decorators: [() => ({ template: '<div class="w-full max-w-5xl"><story /></div>' })],
  render: (args) => ({
    components: { SpatialMap },
    setup: () => ({ args, last: ref('') }),
    template: `
      <div class="flex w-full flex-col gap-2">
        <SpatialMap
          v-bind="args"
          class="h-[32rem]"
          @open="last = 'open ' + $event"
          @open-ghost="last = 'ghost ' + $event"
          @compare="last = 'compare ' + $event.join(' + ')"
        />
        <p class="min-h-[1.4em] text-meta text-fg-muted">{{ last }}</p>
      </div>`,
  }),
} satisfies Meta<typeof SpatialMap>

export default meta
type Story = StoryObj<typeof meta>

/** A neuroscience session: six regions on soft blobs, twelve views placed in their regions, three
 * ghosts, typed edges and a trail of six. Drag to pan, zoom with the wheel, pinch or the corner
 * buttons, and zoom right in to turn nodes into cards. Shift-click two nodes to compare them. */
export const Default: Story = {}

/** Hovering or focusing a node reports its id through `hover`, and `null` when it leaves; ghosts included. */
export const Hover: Story = {
  render: () => ({
    components: { SpatialMap },
    setup: () => ({
      regions: NEUROSCIENCE_REGIONS,
      nodes: NEUROSCIENCE_NODES,
      edges: NEUROSCIENCE_EDGES,
      trail: NEUROSCIENCE_TRAIL,
      focus: 'memory',
      hovered: ref<string | null>(null),
    }),
    template: `
      <div class="flex flex-col gap-2">
        <SpatialMap
          :regions="regions"
          :nodes="nodes"
          :edges="edges"
          :trail="trail"
          :focus="focus"
          class="h-[32rem]"
          @hover="hovered = $event"
        />
        <p class="min-h-[1.4em] text-meta text-fg-muted">{{ hovered ?? 'none' }}</p>
      </div>`,
  }),
}

/** The `node` slot draws each mini card at near zoom. */
export const WithNodeSlot: Story = {
  render: () => ({
    components: { SpatialMap },
    setup: () => ({
      regions: NEUROSCIENCE_REGIONS,
      nodes: NEUROSCIENCE_NODES,
      edges: NEUROSCIENCE_EDGES,
      trail: NEUROSCIENCE_TRAIL,
      focus: 'memory',
      regionTitle: (id: string) => NEUROSCIENCE_REGIONS.find((region) => region.id === id)?.title ?? id,
    }),
    template: `
      <SpatialMap
        :regions="regions"
        :nodes="nodes"
        :edges="edges"
        :trail="trail"
        :focus="focus"
        class="h-[32rem]"
      >
        <template #node="{ node }">
          <span class="flex size-full flex-col justify-between p-3">
            <span class="text-ui text-fg-secondary">{{ regionTitle(node.region) }}</span>
            <span class="grid gap-1.5" aria-hidden="true">
              <span class="h-2 w-3/4 rounded-full bg-surface" />
              <span class="h-2 w-1/2 rounded-full bg-surface" />
            </span>
          </span>
        </template>
      </SpatialMap>`,
  }),
}

/** Early in the session: most regions are still under fog and only ghosts hint at what is near. */
export const EarlySession: Story = {
  args: {
    nodes: NEUROSCIENCE_NODES.filter((node) => ['neuroscience', 'neuron', 'synapse'].includes(node.id) || node.ghost),
    trail: NEUROSCIENCE_TRAIL.slice(0, 2),
    focus: 'neuron',
    edges: NEUROSCIENCE_EDGES.filter((edge) => ['neuroscience', 'neuron', 'synapse', 'gaba', 'engram', 'epilepsy'].includes(edge.from)),
  },
}

/** Positions supplied by the session: x and y win over placement inside a region. */
export const ExplicitPositions: Story = {
  args: {
    regions: NEUROSCIENCE_REGIONS.slice(0, 3),
    nodes: [
      { id: 'a', title: 'Dendrite', icon: NEUROSCIENCE_NODES[3]!.icon, region: 'cells', x: -160, y: 40, current: true },
      { id: 'b', title: 'Axon', icon: NEUROSCIENCE_NODES[4]!.icon, region: 'cells', x: 140, y: -80 },
      { id: 'c', title: 'Ion channel', icon: NEUROSCIENCE_NODES[6]!.icon, region: 'molecules', x: 60, y: 210 },
    ],
    edges: [
      { from: 'a', to: 'b', kind: 'deeper', label: 'sends to' },
      { from: 'b', to: 'c', kind: 'beside' },
    ],
    trail: ['a', 'b'],
    focus: 'a',
  },
}

/** An offset places a node relative to its region's centre: -1 and 1 are the region's edges. */
export const RelativeOffset: Story = {
  args: {
    regions: NEUROSCIENCE_REGIONS.slice(0, 3),
    nodes: [
      { id: 'a', title: 'Dendrite', icon: NEUROSCIENCE_NODES[3]!.icon, region: 'cells', offset: { x: -0.8, y: -0.5 }, current: true },
      { id: 'b', title: 'Axon', icon: NEUROSCIENCE_NODES[4]!.icon, region: 'cells', offset: { x: 0.8, y: 0.5 } },
      { id: 'c', title: 'Ion channel', icon: NEUROSCIENCE_NODES[6]!.icon, region: 'molecules', offset: { x: 0, y: 0 } },
      { id: 'd', title: 'Receptor', icon: NEUROSCIENCE_NODES[7]!.icon, region: 'molecules' },
    ],
    edges: [
      { from: 'a', to: 'b', kind: 'deeper', label: 'sends to' },
      { from: 'c', to: 'd', kind: 'beside' },
    ],
    trail: ['a', 'b'],
    focus: 'a',
  },
}

/** The scrubber that replays the trail, emitting `seek(index)`. */
export const Scrubber: Story = {
  render: () => ({
    components: { TrailScrubber },
    setup: () => ({ trail: NEUROSCIENCE_TRAIL, titles: NEUROSCIENCE_TITLES, current: ref(5) }),
    template: `
      <div class="w-full max-w-md rounded-xl bg-surface-raised p-3">
        <TrailScrubber :current="current" :trail="trail" :titles="titles" @seek="current = $event" />
      </div>`,
  }),
}

// Situations every change has to keep working. See "Situations" in DECISIONS.md.

/** Nothing on the map yet: it still fits, pans and shows its controls. */
export const Empty: Story = { args: { regions: [], nodes: [], edges: [], trail: [], focus: undefined } }

/** One region and one node. */
export const OneRegion: Story = {
  args: {
    regions: NEUROSCIENCE_REGIONS.slice(0, 1),
    nodes: [NEUROSCIENCE_NODES[6]!],
    edges: [],
    trail: ['dopamine'],
    focus: 'dopamine',
  },
}

/** Many nodes in each region, placed deterministically inside it. */
export const ManyNodes: Story = {
  args: (() => {
    const nodes: SpatialNode[] = Array.from({ length: 36 }, (_, i) => ({
      id: `node-${i}`,
      title: `Concept ${i + 1}`,
      icon: NEUROSCIENCE_NODES[i % NEUROSCIENCE_NODES.length]!.icon,
      region: NEUROSCIENCE_REGIONS[i % NEUROSCIENCE_REGIONS.length]!.id,
      ghost: i % 11 === 0,
    }))
    const edges: SpatialEdge[] = nodes.slice(1, 12).map((node, i) => ({
      from: nodes[i]!.id,
      to: node.id,
      kind: (['deeper', 'beside', 'compare', 'asked', 'ghost'] as const)[i % 5]!,
    }))
    return { nodes, edges, trail: nodes.slice(0, 8).map((node) => node.id), focus: nodes[0]!.id }
  })(),
}

/** Long titles in regions and nodes keep their place. */
export const LongTitles: Story = {
  args: {
    regions: NEUROSCIENCE_REGIONS.map((region) => ({ ...region, title: `${region.title} and everything around it` })),
    nodes: NEUROSCIENCE_NODES.map((node) => ({
      ...node,
      title: `${node.title}, told with a name long enough to wrap onto two lines`,
    })),
  },
}

/** A phone. */
export const PhoneWidth: Story = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  decorators: [() => ({ template: '<div class="w-72"><story /></div>' })],
}

/** Two maps on one page keep their camera and their gradient in place. */
export const TwoOnOnePage: Story = {
  render: () => ({
    components: { SpatialMap },
    setup: () => ({ regions: NEUROSCIENCE_REGIONS, nodes: NEUROSCIENCE_NODES, edges: NEUROSCIENCE_EDGES, trail: NEUROSCIENCE_TRAIL }),
    template: `
      <div class="flex flex-col gap-6">
        <SpatialMap :regions="regions" :nodes="nodes" :edges="edges" :trail="trail" focus="memory" label="Map one" class="h-64" />
        <SpatialMap :regions="regions" :nodes="nodes" :edges="edges" :trail="trail" focus="neuron" label="Map two" class="h-64" />
      </div>`,
  }),
}
