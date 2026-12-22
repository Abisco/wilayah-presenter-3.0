import { describe, expect, it } from 'vitest'

import { shouldMovePresentFocus } from './present-focus'

describe('shouldMovePresentFocus', () => {
  it('moves focus after a pointer click', () => {
    expect(shouldMovePresentFocus({ detail: 1 })).toBe(true)
    expect(shouldMovePresentFocus({ detail: 2 })).toBe(true)
  })

  it('leaves focus alone for Enter or Space on a focused control', () => {
    expect(shouldMovePresentFocus({ detail: 0 })).toBe(false)
  })
})
