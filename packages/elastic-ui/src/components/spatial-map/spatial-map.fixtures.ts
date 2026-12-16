import {
  Activity,
  Atom,
  BookOpen,
  Brain,
  CircleDot,
  Dna,
  FlaskConical,
  HeartPulse,
  Network,
  Repeat,
  Sparkles,
  TrendingUp,
  Zap,
} from '@lucide/vue'
import type { SpatialEdge, SpatialNode, SpatialRegion } from './spatial-map.types'

export const NEUROSCIENCE_REGIONS: SpatialRegion[] = [
  { id: 'molecules', title: 'Molecules', icon: Atom },
  { id: 'cells', title: 'Cells', icon: Dna },
  { id: 'circuits', title: 'Circuits', icon: Network },
  { id: 'brain', title: 'Brain', icon: Brain },
  { id: 'behaviour', title: 'Behaviour', icon: Activity },
  { id: 'disease', title: 'Disease', icon: HeartPulse },
]

export const NEUROSCIENCE_NODES: SpatialNode[] = [
  { id: 'neuroscience', title: 'Neuroscience', icon: Brain, region: 'brain', known: true },
  { id: 'hippocampus', title: 'Hippocampus', icon: Brain, region: 'brain' },
  { id: 'amygdala', title: 'Amygdala', icon: Activity, region: 'brain' },
  { id: 'neuron', title: 'Neuron', icon: Zap, region: 'cells' },
  { id: 'synapse', title: 'Synapse', icon: CircleDot, region: 'cells' },
  { id: 'glia', title: 'Glia', icon: Network, region: 'cells' },
  { id: 'dopamine', title: 'Dopamine', icon: FlaskConical, region: 'molecules' },
  { id: 'glutamate', title: 'Glutamate', icon: Atom, region: 'molecules' },
  { id: 'ltp', title: 'Long-term potentiation', icon: TrendingUp, region: 'circuits' },
  { id: 'plasticity', title: 'Plasticity', icon: Sparkles, region: 'circuits' },
  { id: 'memory', title: 'Memory', icon: BookOpen, region: 'behaviour', current: true },
  { id: 'habit', title: 'Habit', icon: Repeat, region: 'behaviour' },
  { id: 'gaba', title: 'GABA', icon: Atom, region: 'molecules', ghost: true },
  { id: 'engram', title: 'Engram', icon: Network, region: 'circuits', ghost: true },
  { id: 'epilepsy', title: 'Epilepsy', icon: Zap, region: 'disease', ghost: true },
]

export const NEUROSCIENCE_EDGES: SpatialEdge[] = [
  { from: 'neuroscience', to: 'neuron', kind: 'deeper' },
  { from: 'neuroscience', to: 'hippocampus', kind: 'beside', label: 'part of' },
  { from: 'neuron', to: 'synapse', kind: 'deeper', label: 'signals through' },
  { from: 'synapse', to: 'dopamine', kind: 'beside', label: 'released by' },
  { from: 'dopamine', to: 'ltp', kind: 'asked', label: 'what if it rises?' },
  { from: 'ltp', to: 'memory', kind: 'deeper', label: 'consolidates' },
  { from: 'synapse', to: 'glia', kind: 'compare', label: 'contrasts with' },
  { from: 'memory', to: 'habit', kind: 'what_if', label: 'repeated into' },
  { from: 'synapse', to: 'gaba', kind: 'ghost', label: 'balances' },
  { from: 'ltp', to: 'engram', kind: 'ghost' },
  { from: 'dopamine', to: 'epilepsy', kind: 'ghost' },
]

export const NEUROSCIENCE_TRAIL = ['neuroscience', 'neuron', 'synapse', 'dopamine', 'ltp', 'memory']

export const NEUROSCIENCE_TITLES: Record<string, string> = Object.fromEntries(
  NEUROSCIENCE_NODES.map((node) => [node.id, node.title]),
)
