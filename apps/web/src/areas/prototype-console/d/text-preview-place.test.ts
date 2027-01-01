import { describe, expect, it } from 'vitest'

import { overlapArea, placePreview, type Box } from './text-preview-place'

const view = { width: 1440, height: 900 }
const size = { width: 440, height: 300 }
const row: Box = { left: 20, top: 200, width: 300, height: 40 }
const stage: Box = { left: 439, top: 92, width: 720, height: 405 }

function boxOf(spot: { left: number; top: number }): Box {
  return { ...spot, ...size }
}

describe('placePreview', () => {
  it('never covers the hovered item and stays inside the viewport', () => {
    const rows: Box[] = [
      row,
      { left: 1100, top: 40, width: 300, height: 40 },
      { left: 400, top: 860, width: 300, height: 40 },
      { left: 0, top: 0, width: 1440, height: 20 },
    ]

    for (const anchor of rows) {
      const spot = placePreview(anchor, size, view, [stage])
      const box = boxOf(spot)

      expect(overlapArea(box, anchor)).toBe(0)
      expect(box.left).toBeGreaterThanOrEqual(8)
      expect(box.top).toBeGreaterThanOrEqual(8)
      expect(box.left + size.width).toBeLessThanOrEqual(view.width - 8)
      expect(box.top + size.height).toBeLessThanOrEqual(view.height - 8)
    }
  })

  it('prefers a spot that leaves the stage clear when one exists', () => {
    const spot = placePreview(row, size, view, [stage])

    expect(overlapArea(boxOf(spot), stage)).toBe(0)
    expect(spot.left).toBeGreaterThan(row.left + row.width)
  })

  it('covers the least of the stage when it cannot be avoided', () => {
    const tall = { width: 440, height: 880 }
    const spot = placePreview(row, tall, view, [stage])
    const box = { ...spot, ...tall }

    expect(overlapArea(box, row)).toBe(0)
    expect(overlapArea(box, stage)).toBeLessThan(stage.width * stage.height)
  })

  it('still returns a position on a tiny viewport', () => {
    const spot = placePreview(row, size, { width: 300, height: 200 }, [])

    expect(Number.isFinite(spot.left)).toBe(true)
    expect(Number.isFinite(spot.top)).toBe(true)
  })

  it('keeps off a heavier zone even when that covers more of the stage', () => {
    const small = { width: 460, height: 379 }
    const narrow: Box = { left: 21, top: 414, width: 355, height: 60 }
    const library = { left: 12, top: 52, width: 373, height: 656, weight: 2 }
    const box = { left: 397, top: 92, width: 609, height: 343 }
    const spot = placePreview(narrow, small, { width: 1280, height: 720 }, [box, library])

    expect(overlapArea({ ...spot, ...small }, library)).toBeLessThan(5000)
  })
})
