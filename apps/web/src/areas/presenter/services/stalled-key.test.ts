import { describe, expect, it } from 'vitest'

import { keepStalledKey } from './stalled-key'

describe('keepStalledKey', () => {
  it('keeps a stalled key while the same key is waiting', () => {
    expect(keepStalledKey('slide-a', 'slide-a')).toBe('slide-a')
  })

  it('forgets the stalled key once nothing is waiting, so it waits again next time', () => {
    expect(keepStalledKey('slide-a', null)).toBeNull()
  })
})
