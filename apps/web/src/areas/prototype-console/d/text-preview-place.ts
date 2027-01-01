export interface Box {
  left: number
  top: number
  width: number
  height: number
}

// Something to keep clear of. A heavier weight makes covering it cost more (the library column, where the reader is
// working, weighs more than the stage).
export interface Avoid extends Box {
  weight?: number
}

export interface Size {
  width: number
  height: number
}

const right = (box: Box) => box.left + box.width
const bottom = (box: Box) => box.top + box.height

export function overlapArea(a: Box, b: Box): number {
  const width = Math.min(right(a), right(b)) - Math.max(a.left, b.left)
  const height = Math.min(bottom(a), bottom(b)) - Math.max(a.top, b.top)

  return width > 0 && height > 0 ? width * height : 0
}

const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value))

// Picks where the preview goes. Every candidate sits beside the hovered item (right, left, below or above), is clamped
// into the viewport, and is thrown away if it would cover the item. Of the rest, the one that covers the least of the
// areas to keep clear (the stage and the On air strip) wins, and the earlier candidate wins a tie.
export function placePreview(
  anchor: Box,
  size: Size,
  view: Size,
  avoid: readonly Avoid[] = [],
  margin = 8,
  gap = 8,
): { left: number; top: number } {
  const maxLeft = view.width - size.width - margin
  const maxTop = view.height - size.height - margin
  const inside = (left: number, top: number) => ({
    left: clamp(left, margin, Math.max(margin, maxLeft)),
    top: clamp(top, margin, Math.max(margin, maxTop)),
  })
  const sideLefts = [right(anchor) + gap, anchor.left - gap - size.width]
  const sideTops = [anchor.top, bottom(anchor) - size.height, maxTop, margin]
  const edgeTops = [bottom(anchor) + gap, anchor.top - gap - size.height]
  const edgeLefts = [anchor.left, right(anchor) - size.width]
  const candidates = [
    ...sideLefts.flatMap((left) => sideTops.map((top) => inside(left, top))),
    ...edgeTops.flatMap((top) => edgeLefts.map((left) => inside(left, top))),
  ]
  const boxOf = (spot: { left: number; top: number }): Box => ({ ...spot, ...size })
  const clear = candidates.filter((spot) => overlapArea(boxOf(spot), anchor) === 0)
  const pool = clear.length > 0 ? clear : candidates
  let best = pool[0] ?? inside(anchor.left, bottom(anchor) + gap)
  let bestCost = Infinity

  pool.forEach((spot, order) => {
    const cost =
      avoid.reduce(
        (sum, box) => sum + overlapArea(boxOf(spot), box) * (box.weight ?? 1),
        0,
      ) +
      order * 0.01

    if (cost < bestCost) {
      best = spot
      bestCost = cost
    }
  })

  return best
}
