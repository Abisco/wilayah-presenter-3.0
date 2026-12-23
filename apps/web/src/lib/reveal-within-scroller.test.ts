import { describe, expect, it } from 'vitest'

import { getRevealedScrollTop } from './reveal-within-scroller'

const scroller = { scrollTop: 100, scrollerBottom: 500, scrollerTop: 100 }

describe('revealing a node inside a scroller', () => {
  it('does nothing when the node is already visible', () => {
    expect(
      getRevealedScrollTop({ ...scroller, nodeBottom: 300, nodeTop: 200 }),
    ).toBeNull()
  })

  it('scrolls down just far enough for a node below the fold', () => {
    expect(getRevealedScrollTop({ ...scroller, nodeBottom: 560, nodeTop: 480 })).toBe(160)
  })

  it('never scrolls past the node top when the node is taller than the scroller', () => {
    expect(getRevealedScrollTop({ ...scroller, nodeBottom: 1300, nodeTop: 520 })).toBe(
      520,
    )
  })

  it('scrolls up for a node above the fold', () => {
    expect(getRevealedScrollTop({ ...scroller, nodeBottom: 90, nodeTop: 40 })).toBe(40)
  })
})
