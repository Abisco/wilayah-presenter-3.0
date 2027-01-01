import { describe, expect, it } from 'vitest'

import { overlapArea, placePreview, type Box } from './text-preview-place'

const view = { width: 1440, height: 900 }
const size = { width: 400, height: 378 }
const row: Box = { left: 20, top: 200, width: 390, height: 60 }
// The 1440x900 layout: the stage, the On air strip and the transport row, with the library column on the left.
const stage: Box = { left: 446, top: 92, width: 720, height: 405 }
const strip: Box = { left: 446, top: 52, width: 720, height: 32 }
const transport: Box = { left: 446, top: 505, width: 720, height: 56 }
const library = { left: 12, top: 52, width: 422, height: 836, weight: 2 }
const zones = [stage, strip, transport, library]

function boxOf(spot: { left: number; top: number; height: number }): Box {
  return { left: spot.left, top: spot.top, width: size.width, height: spot.height }
}

describe('placePreview', () => {
  it('never covers the hovered item and stays inside the viewport', () => {
    const anchors: Box[] = [
      row,
      { left: 1100, top: 40, width: 300, height: 40 },
      { left: 400, top: 860, width: 300, height: 40 },
      { left: 0, top: 0, width: 1440, height: 20 },
    ]

    for (const anchor of anchors) {
      const box = boxOf(placePreview(anchor, size, view, zones))

      expect(overlapArea(box, anchor)).toBe(0)
      expect(box.left).toBeGreaterThanOrEqual(8)
      expect(box.top).toBeGreaterThanOrEqual(8)
      expect(box.left + box.width).toBeLessThanOrEqual(view.width - 8)
      expect(box.top + box.height).toBeLessThanOrEqual(view.height - 8)
    }
  })

  it('shrinks the card to fit the band under the transport row rather than cover the stage', () => {
    const placed = placePreview(row, size, view, zones)
    const box = boxOf(placed)

    expect(placed.height).toBeLessThan(size.height)
    expect(placed.height).toBeGreaterThanOrEqual(150)
    expect(overlapArea(box, stage)).toBe(0)
    expect(overlapArea(box, transport)).toBe(0)
    expect(box.top).toBeGreaterThanOrEqual(transport.top + transport.height)
  })

  it('keeps the full height when there is room', () => {
    const roomy = { width: 400, height: 200 }
    const placed = placePreview(row, roomy, view, zones)

    expect(placed.height).toBe(200)
  })

  it('opens beside a Queue entry on the right, leftwards, under the transport row', () => {
    const entry: Box = { left: 1220, top: 540, width: 160, height: 36 }
    const placed = placePreview(entry, size, view, zones)
    const box = boxOf(placed)

    expect(box.left + box.width).toBeLessThanOrEqual(entry.left)
    expect(overlapArea(box, stage)).toBe(0)
    expect(overlapArea(box, transport)).toBe(0)
  })

  it('goes under the Next card, not over the transport row it belongs to', () => {
    const next: Box = { left: 960, top: 505, width: 206, height: 56 }
    const box = boxOf(placePreview(next, size, view, zones))

    expect(overlapArea(box, next)).toBe(0)
    expect(overlapArea(box, stage)).toBe(0)
    expect(box.top).toBeGreaterThanOrEqual(next.top + next.height)
  })

  it('covers as little of the stage as it can when the band is too short', () => {
    const short = { width: 1280, height: 520 }
    const placed = placePreview(
      { left: 21, top: 300, width: 355, height: 58 },
      size,
      short,
      [
        { left: 397, top: 92, width: 609, height: 343 },
        { left: 397, top: 443, width: 609, height: 90 },
      ],
    )

    expect(placed.height).toBeGreaterThanOrEqual(150)
    expect(placed.top + placed.height).toBeLessThanOrEqual(short.height - 8)
  })

  it('still returns a position on a tiny viewport', () => {
    const placed = placePreview(row, size, { width: 300, height: 200 }, [])

    expect(Number.isFinite(placed.left)).toBe(true)
    expect(Number.isFinite(placed.top)).toBe(true)
    expect(placed.height).toBeLessThanOrEqual(200)
  })
})
