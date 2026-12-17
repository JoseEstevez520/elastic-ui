import type { Component } from 'vue'

/** One leaf of the mind map: a view already seen, or a ghost not made yet. */
export interface MindMapNode {
  id: string
  title: string
  /** A Lucide icon component, as in the rest of the library. */
  icon?: Component
  ghost?: boolean
  /** Already known: dimmed, so what is new reads first. */
  known?: boolean
  current?: boolean
  summary?: string
  /** Position in the trail, 1-based; left out when the node is not in the trail. */
  trail?: number
}

/** One area around the topic: its name and the leaves that belong to it. */
export interface MindMapArea {
  id: string
  title: string
  icon?: Component
  nodes: MindMapNode[]
}

/** A relation between two leaves, hidden until one of them is selected. */
export interface MindMapRelation {
  from: string
  to: string
  label?: string
}
