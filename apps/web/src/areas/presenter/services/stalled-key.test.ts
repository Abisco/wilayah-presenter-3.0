import { describe, expect, it } from 'vitest'

import { keepStalledKey } from './stalled-key'

describe('keepStalledKey', () => {
  it('keeps a stalled key while the same key is waiting', () => {
    expect(keepStalledKey('slide-a', 'slide-a')).toBe('slide-a')
  })

  it('forgets the stalled key once nothing is waiting, so it waits again next time', () => {
    expect(keepStalledKey('slide-a', null)).toBeNull()
  })

  it('forgets it when another key shows up, so A, B, A waits for A all over again', () => {
    let stalled: string | null = 'slide-a'

    stalled = keepStalledKey(stalled, 'slide-b')
    expect(stalled).toBeNull()
    stalled = keepStalledKey(stalled, 'slide-a')
    expect(stalled).toBeNull()
  })

  it('has nothing to keep when nothing had stalled', () => {
    expect(keepStalledKey(null, 'slide-a')).toBeNull()
    expect(keepStalledKey(null, null)).toBeNull()
  })
})
