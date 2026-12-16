import { cva, type VariantProps } from 'class-variance-authority'

/** The face of a node at mid zoom: its icon tile and name. */
export const spatialNodeTileVariants = /* @__PURE__ */ cva(
  [
    'grid size-14 shrink-0 place-items-center rounded-[17px] border transition-[background-color,border-color] duration-200 ease-emphasized motion-reduce:transition-none',
    'group-hover:border-border-strong group-focus-visible:border-accent group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent',
  ],
  {
    variants: {
      ghost: {
        true: 'border-dashed border-border-strong bg-bg text-fg-muted',
        false: 'border-border bg-surface-raised text-fg',
      },
      current: {
        true: 'border-2 border-fg-secondary',
        false: '',
      },
      selected: {
        true: 'border-2 border-fg outline-2 outline-offset-2 outline-fg',
        false: '',
      },
    },
    defaultVariants: { ghost: false, current: false, selected: false },
  },
)

export type SpatialNodeTileVariants = VariantProps<typeof spatialNodeTileVariants>

export const spatialNodeLabelVariants = /* @__PURE__ */ cva(
  'max-w-[170px] rounded-md px-1.5 py-0.5 text-center text-label text-fg',
  {
    variants: {
      ghost: {
        true: 'bg-transparent font-normal text-fg-muted',
        false: 'bg-bg',
      },
    },
    defaultVariants: { ghost: false },
  },
)

/** The face of a node at near zoom: a mini card that holds the `node` slot. */
export const spatialNodeCardVariants = /* @__PURE__ */ cva(
  [
    'relative block h-[162px] w-[220px] overflow-hidden rounded-[20px] bg-surface-raised text-left',
    'outline outline-1 -outline-offset-1 outline-border transition-[outline-color] duration-200 ease-emphasized motion-reduce:transition-none',
    'group-hover:outline-border-strong group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent',
  ],
  {
    variants: {
      ghost: {
        true: 'bg-bg outline-border-strong [outline-style:dashed]',
        false: '',
      },
      current: {
        true: 'outline-2 outline-fg-secondary',
        false: '',
      },
      selected: {
        true: 'outline-2 outline-fg',
        false: '',
      },
    },
    defaultVariants: { ghost: false, current: false, selected: false },
  },
)

export type SpatialNodeCardVariants = VariantProps<typeof spatialNodeCardVariants>

export interface EdgeStyle {
  stroke: string
  width: number
  dash?: string
  opacity: number
}

/**
 * Typed edges: deeper solid, beside dashed, compare dash-dot, asked thin, ghost faint. All grey,
 * so the accent stays for the trail.
 */
export const spatialEdgeStyles: Record<string, EdgeStyle> = {
  deeper: { stroke: 'var(--spatial-map-edge, var(--color-fg-faint))', width: 1.25, opacity: 0.5 },
  beside: { stroke: 'var(--spatial-map-edge, var(--color-fg-faint))', width: 1.25, dash: '6 5', opacity: 0.45 },
  compare: { stroke: 'var(--spatial-map-edge, var(--color-fg-faint))', width: 1.25, dash: '7 4 2 4', opacity: 0.45 },
  asked: { stroke: 'var(--spatial-map-edge-quiet, var(--color-fg-faint))', width: 1.1, opacity: 0.35 },
  ghost: { stroke: 'var(--spatial-map-edge-quiet, var(--color-fg-faint))', width: 1.25, dash: '2 6', opacity: 0.4 },
  start: { stroke: 'var(--spatial-map-edge-quiet, var(--color-fg-faint))', width: 1.1, opacity: 0.35 },
  what_if: { stroke: 'var(--spatial-map-edge, var(--color-fg-faint))', width: 1.25, dash: '3 5', opacity: 0.4 },
  rewrite: { stroke: 'var(--spatial-map-edge, var(--color-fg-faint))', width: 1.25, dash: '3 5', opacity: 0.4 },
}
