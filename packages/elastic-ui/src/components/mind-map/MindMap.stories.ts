import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { Brain, FlaskConical, Layers, Network, Users } from '@lucide/vue'
import { ref } from 'vue'
import MindMap from './MindMap.vue'
import type { MindMapArea } from './mind-map.types'

const AREAS: MindMapArea[] = [
  {
    id: 'molecules',
    title: 'Moléculas',
    icon: FlaskConical,
    nodes: [
      { id: 'neurotransmitters', title: 'Neurotransmisores', icon: FlaskConical, trail: 1 },
      { id: 'dopamine', title: 'Dopamina', icon: FlaskConical },
      { id: 'glutamate', title: 'Glutamato', icon: FlaskConical, ghost: true },
    ],
  },
  {
    id: 'cells',
    title: 'Células',
    icon: Layers,
    nodes: [
      { id: 'neuron', title: 'Neurona', icon: Brain, current: true, trail: 2, summary: 'Recibe, integra y envía señales.' },
      { id: 'synapse', title: 'Sinapsis', icon: Brain, summary: 'El hueco de 20 nm entre dos células.' },
      { id: 'glia', title: 'Glía', icon: Brain, ghost: true },
    ],
  },
  {
    id: 'circuits',
    title: 'Circuitos',
    icon: Network,
    nodes: [
      { id: 'circuits', title: 'Redes neuronales', icon: Network },
      { id: 'reflex', title: 'Arco reflejo', icon: Network, trail: 3 },
      { id: 'plasticity', title: 'Plasticidad', icon: Network, ghost: true },
    ],
  },
  {
    id: 'behaviour',
    title: 'Conducta',
    icon: Users,
    nodes: [
      { id: 'learning', title: 'Aprendizaje', icon: Users },
      { id: 'memory', title: 'Memoria', icon: Users, ghost: true },
    ],
  },
]

const RELATIONS = [
  { from: 'neurotransmitters', to: 'synapse', label: 'cruzan' },
  { from: 'dopamine', to: 'learning', label: 'refuerza' },
  { from: 'plasticity', to: 'memory', label: 'sostiene' },
  { from: 'synapse', to: 'plasticity', label: 'cambia' },
]

const meta = {
  title: 'Content/MindMap',
  component: MindMap,
  parameters: { layout: 'padded' },
  decorators: [() => ({ template: '<div class="h-[34rem] w-full max-w-5xl"><story /></div>' })],
  args: {
    topic: 'Neurociencia',
    areas: AREAS,
    relations: RELATIONS,
    openLabel: 'Abrir',
  },
  render: (args) => ({
    components: { MindMap },
    setup: () => ({ args, last: ref('') }),
    template: `
      <div class="flex h-full flex-col gap-2">
        <MindMap v-bind="args" class="min-h-0 flex-1" @open="last = 'open ' + $event" @compare="last = 'compare ' + $event.join(' + ')" />
        <p class="min-h-[1.4em] text-meta text-fg-muted">{{ last }}</p>
      </div>`,
  }),
} satisfies Meta<typeof MindMap>
export default meta
type Story = StoryObj<typeof meta>

/** The topic in the centre, areas around it, leaves under each area. Fold an area, select a leaf to see its relations, double-click or use the bar to open it. */
export const Default: Story = {}

/** Many nodes and long Spanish names still wrap and scroll without overlapping. */
export const LongTitles: Story = {
  args: {
    topic: 'La comunicación entre las neuronas y los circuitos que sostienen el aprendizaje',
    areas: AREAS.map((area, index) => ({
      ...area,
      title: `${area.title} y los procesos que ocurren alrededor`,
      nodes: [
        ...area.nodes.map((node) => ({ ...node, title: `${node.title} en el sistema nervioso central y periférico` })),
        ...Array.from({ length: index === 1 ? 8 : 2 }, (_, i) => ({
          id: `${area.id}-extra-${i}`,
          title: `Concepto adicional ${i + 1} con un nombre largo para probar el ajuste de línea`,
          ghost: i % 2 === 0,
        })),
      ],
    })),
  },
}

/** Narrow screens become a tree in one column; a related leaf names its relation instead of drawing a line. */
export const Narrow: Story = {
  parameters: { viewport: { defaultViewport: 'mobile1' } },
  decorators: [() => ({ template: '<div class="h-[34rem] w-[360px] max-w-full"><story /></div>' })],
}
