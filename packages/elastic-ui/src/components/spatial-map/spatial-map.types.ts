import type { Component } from 'vue'

/** How one view led to another. Styles follow the gesture that made it. */
export type SpatialEdgeKind =
  | 'start'
  | 'deeper'
  | 'beside'
  | 'compare'
  | 'asked'
  | 'ghost'
  | 'what_if'
  | 'rewrite'

export interface SpatialRegion {
  id: string
  title: string
  /** A Lucide icon component, as in the rest of the library. */
  icon?: Component
}

export interface SpatialNode {
  id: string
  title: string
  icon?: Component
  /** The region the node lives in. */
  region: string
  /** Explicit world position. Without both x and y, the node is placed inside its region. */
  x?: number
  y?: number
  /**
   * Position relative to the node's region: each axis runs from -1 (the region's edge) to 1
   * (the opposite edge). The map places it inside its own region box. Ignored when x and y are given.
   */
  offset?: { x: number; y: number }
  /** Marked as already known: dimmed, so what is new reads first. */
  known?: boolean
  /** A faint, half-made node for a near topic not seen yet. */
  ghost?: boolean
  /** The node in focus, if the focus is not given as `focus`. */
  current?: boolean
}

export interface SpatialEdge {
  from: string
  to: string
  kind: SpatialEdgeKind
  label?: string
}

export interface SpatialPoint {
  x: number
  y: number
}
