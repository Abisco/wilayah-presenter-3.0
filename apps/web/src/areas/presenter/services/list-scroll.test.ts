import { describe, expect, it } from 'vitest'

import { revealedListScrollTop } from './list-scroll'

const list = { containerHeight: 400, containerTop: 100 }

describe('revealedListScrollTop', () => {
  it('leaves the list alone when the item is already fully visible', () => {
    expect(
      revealedListScrollTop({ ...list, itemHeight: 80, itemTop: 300, scrollTop: 50 }),
    ).toBeNull()
  })

  it('centres an item below the visible part', () => {
    // Item sits 1000px down the list: offset = 1100 - 100 + 0.
    expect(
      revealedListScrollTop({ ...list, itemHeight: 80, itemTop: 1100, scrollTop: 0 }),
    ).toBe(1000 - (400 - 80) / 2)
  })

  it('centres an item above the visible part', () => {
    expect(
      revealedListScrollTop({ ...list, itemHeight: 80, itemTop: -400, scrollTop: 800 }),
    ).toBe(800 + (-400 - 100) - 160)
  })

  it('scrolls to reveal an item that is only partly visible', () => {
    expect(
      revealedListScrollTop({ ...list, itemHeight: 80, itemTop: 450, scrollTop: 0 }),
    ).not.toBeNull()
  })

  it('never returns a negative scroll position', () => {
    expect(
      revealedListScrollTop({ ...list, itemHeight: 80, itemTop: 90, scrollTop: 0 }),
    ).toBe(0)
  })
})
