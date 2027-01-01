export interface Box {
  left: number
  top: number
  width: number
  height: number
}

// A zone to keep clear of; a heavier weight costs more to cover.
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

export interface Placed {
  left: number
  top: number
  // The height the card is allowed to grow to; the text inside scrolls when it is longer.
  height: number
}

// Picks where, and how tall, the card is: beside the hovered item, never over it, trying shorter heights down to
// `minHeight`. A candidate costs what it covers of the weighted zones plus a small price per pixel of height lost.
export function placePreview(
  anchor: Box,
  size: Size,
  view: Size,
  avoid: readonly Avoid[] = [],
  minHeight = 150,
  margin = 8,
  gap = 8,
): Placed {
  const tallest = Math.min(size.height, view.height - 2 * margin)
  const lowest = Math.min(minHeight, tallest)
  const heights: number[] = []

  for (let height = tallest; height > lowest; height -= 10) heights.push(height)
  heights.push(lowest)

  let best: Placed = { left: margin, top: margin, height: lowest }
  let bestCost = Infinity

  for (const height of heights) {
    const maxLeft = view.width - size.width - margin
    const maxTop = view.height - height - margin
    const inside = (left: number, top: number) => ({
      left: clamp(left, margin, Math.max(margin, maxLeft)),
      top: clamp(top, margin, Math.max(margin, maxTop)),
    })
    const sideLefts = [right(anchor) + gap, anchor.left - gap - size.width]
    const sideTops = [anchor.top, bottom(anchor) - height, maxTop, margin]
    const edgeTops = [bottom(anchor) + gap, anchor.top - gap - height]
    const edgeLefts = [anchor.left, right(anchor) - size.width]
    const candidates = [
      ...sideLefts.flatMap((left) => sideTops.map((top) => inside(left, top))),
      ...edgeTops.flatMap((top) => edgeLefts.map((left) => inside(left, top))),
    ]
    const boxOf = (spot: { left: number; top: number }): Box => ({
      ...spot,
      width: size.width,
      height,
    })
    const clear = candidates.filter((spot) => overlapArea(boxOf(spot), anchor) === 0)
    const pool = clear.length > 0 ? clear : candidates

    pool.forEach((spot, order) => {
      const covered = avoid.reduce(
        (sum, box) => sum + overlapArea(boxOf(spot), box) * (box.weight ?? 1),
        0,
      )
      const cost = covered + (tallest - height) * size.width * 0.25 + order * 0.01

      if (cost < bestCost) {
        best = { ...spot, height }
        bestCost = cost
      }
    })
  }

  return best
}
