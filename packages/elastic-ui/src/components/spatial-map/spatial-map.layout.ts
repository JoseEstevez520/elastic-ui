import type { SpatialNode, SpatialPoint, SpatialRegion } from './spatial-map.types'

export const REGION_CELL_W = 860
export const REGION_CELL_H = 560
export const REGION_GAP = 90
export const REGION_RX = 378
export const REGION_RY = 207

export interface RegionPlacement {
  id: string
  index: number
  cx: number
  cy: number
  rx: number
  ry: number
  labelX: number
  labelY: number
}

export interface SpatialBounds {
  x0: number
  y0: number
  x1: number
  y1: number
}

export interface SpatialLayout {
  regions: RegionPlacement[]
  positions: Map<string, SpatialPoint>
  bounds: SpatialBounds
}

/** A small deterministic hash, so a node without x/y always lands in the same place. */
function hashOf(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) / 4294967295
}

function gridPlace(
  ids: string[],
  center: SpatialPoint,
  spreadX: number,
  spreadY: number,
  maxCols: number,
): Map<string, SpatialPoint> {
  const positions = new Map<string, SpatialPoint>()
  const sorted = [...ids].sort((a, b) => a.localeCompare(b))
  const count = sorted.length
  if (!count) return positions
  const cols = Math.max(1, Math.min(maxCols, Math.ceil(Math.sqrt(count))))
  const rows = Math.ceil(count / cols)
  const spacingX = cols > 1 ? Math.min(290, spreadX / (cols - 1)) : 0
  const spacingY = rows > 1 ? Math.min(210, spreadY / (rows - 1)) : 0
  sorted.forEach((id, i) => {
    const row = Math.floor(i / cols)
    const inRow = Math.min(cols, count - row * cols)
    const column = i - row * cols
    const jitter = hashOf(id)
    const jitterX = (jitter - 0.5) * 24
    const jitterY = (hashOf(`${id}:y`) - 0.5) * 20
    positions.set(id, {
      x: center.x + (column - (inRow - 1) / 2) * spacingX + jitterX,
      y: center.y + (row - (rows - 1) / 2) * spacingY + jitterY,
    })
  })
  // The jitter and uneven last row shift the cluster a little: put its centre back on the region.
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const point of positions.values()) {
    minX = Math.min(minX, point.x)
    maxX = Math.max(maxX, point.x)
    minY = Math.min(minY, point.y)
    maxY = Math.max(maxY, point.y)
  }
  const shiftX = center.x - (minX + maxX) / 2
  const shiftY = center.y - (minY + maxY) / 2
  for (const point of positions.values()) {
    point.x += shiftX
    point.y += shiftY
  }
  return positions
}

/**
 * Places regions on a grid and nodes inside their region, all from the data alone: the same
 * regions and nodes always give the same map. Nodes with both x and y keep their position.
 */
export function layoutSpatialMap(regions: SpatialRegion[], nodes: SpatialNode[]): SpatialLayout {
  const cols = Math.max(1, Math.ceil(Math.sqrt(Math.max(1, regions.length))))
  const placements: RegionPlacement[] = regions.map((region, index) => {
    const col = index % cols
    const row = Math.floor(index / cols)
    const cx = col * (REGION_CELL_W + REGION_GAP) + REGION_CELL_W / 2
    const cy = row * (REGION_CELL_H + REGION_GAP) + REGION_CELL_H / 2
    return {
      id: region.id,
      index,
      cx,
      cy,
      rx: REGION_RX,
      ry: REGION_RY,
      labelX: cx,
      labelY: cy - REGION_RY - 34,
    }
  })
  const regionById = new Map(placements.map((placement) => [placement.id, placement]))

  const positions = new Map<string, SpatialPoint>()
  const byRegion = new Map<string, string[]>()
  const unplaced: string[] = []
  for (const node of nodes) {
    if (
      typeof node.x === 'number' &&
      typeof node.y === 'number' &&
      Number.isFinite(node.x) &&
      Number.isFinite(node.y)
    ) {
      positions.set(node.id, { x: node.x, y: node.y })
      continue
    }
    if (regionById.has(node.region)) {
      const ids = byRegion.get(node.region) ?? []
      ids.push(node.id)
      byRegion.set(node.region, ids)
    } else {
      unplaced.push(node.id)
    }
  }
  for (const [regionId, ids] of byRegion) {
    const region = regionById.get(regionId)!
    const placed = gridPlace(ids, { x: region.cx, y: region.cy }, region.rx * 1.35, region.ry * 1.35, 4)
    for (const [id, point] of placed) positions.set(id, point)
  }
  if (unplaced.length) {
    const placed = gridPlace(unplaced, { x: 0, y: 0 }, 720, 420, 3)
    for (const [id, point] of placed) positions.set(id, point)
  }

  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  const include = (x: number, y: number) => {
    x0 = Math.min(x0, x)
    y0 = Math.min(y0, y)
    x1 = Math.max(x1, x)
    y1 = Math.max(y1, y)
  }
  for (const region of placements) {
    include(region.cx - region.rx - 60, region.cy - region.ry - 60)
    include(region.cx + region.rx + 60, region.cy + region.ry + 60)
    include(region.labelX, region.labelY - 40)
  }
  for (const point of positions.values()) {
    include(point.x - 170, point.y - 130)
    include(point.x + 170, point.y + 130)
  }
  if (!Number.isFinite(x0)) {
    x0 = -400
    y0 = -300
    x1 = 400
    y1 = 300
  }
  return { regions: placements, positions, bounds: { x0, y0, x1, y1 } }
}

export interface Curve {
  d: string
  midpoint: SpatialPoint
}

/** A gentle quadratic curve between two points, bending the other way on alternating edges. */
export function curveBetween(a: SpatialPoint, b: SpatialPoint, index: number): Curve {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1
  // Long edges cross unrelated regions, so their curvature drops as the distance grows.
  const bend = (index % 2 ? 1 : -1) * Math.min((length * 0.12) / (1 + length / 700), 90)
  const cx = (a.x + b.x) / 2 - (dy / length) * bend
  const cy = (a.y + b.y) / 2 + (dx / length) * bend
  return {
    d: `M${a.x} ${a.y} Q${cx} ${cy} ${b.x} ${b.y}`,
    midpoint: { x: (a.x + 2 * cx + b.x) / 4, y: (a.y + 2 * cy + b.y) / 4 },
  }
}
