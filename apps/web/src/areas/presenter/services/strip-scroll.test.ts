import { describe, expect, it } from 'vitest'

import { centeredStripScrollLeft } from './strip-scroll'

describe('centeredStripScrollLeft', () => {
  const strip = { containerLeft: 100, containerWidth: 400 }

  it('centres a tile that sits to the right of the visible strip', () => {
    expect(
      centeredStripScrollLeft({
        ...strip,
        itemLeft: 700,
        itemWidth: 200,
        scrollLeft: 50,
      }),
    ).toBe(50 + 600 - 100)
  })

  it('never returns a negative offset for a tile at the start', () => {
    expect(
      centeredStripScrollLeft({ ...strip, itemLeft: 110, itemWidth: 200, scrollLeft: 0 }),
    ).toBe(0)
  })
})
