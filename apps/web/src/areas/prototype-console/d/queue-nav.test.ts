import { describe, expect, it } from 'vitest'

import type { Cursor, DSequence } from './corpus'
import type { QueueEntry } from './model'
import { inEntry, placeIn, stepTarget } from './queue-nav'

const lookup = (id: string) =>
  ({ id, slides: new Array(5).fill({}) }) as unknown as DSequence
const at = (sequenceId: string, index: number): Cursor => ({ sequenceId, index })
const entry = (id: number, cursor: Cursor, end?: number): QueueEntry => ({
  id,
  cursor,
  end,
})

describe('inEntry', () => {
  it('covers a single slide and a range, and nothing else', () => {
    expect(inEntry(at('a', 2), entry(1, at('a', 2)))).toBe(true)
    expect(inEntry(at('a', 3), entry(1, at('a', 2)))).toBe(false)
    expect(inEntry(at('a', 3), entry(1, at('a', 1), 4))).toBe(true)
    expect(inEntry(at('b', 3), entry(1, at('a', 1), 4))).toBe(false)
    expect(inEntry(null, entry(1, at('a', 1)))).toBe(false)
  })
})

describe('stepTarget', () => {
  const queue = [entry(1, at('a', 1)), entry(2, at('b', 0), 2), entry(3, at('c', 4))]

  it('steps the library item when no run is following', () => {
    expect(stepTarget(at('a', 1), 1, null, lookup)).toEqual(at('a', 2))
    expect(stepTarget(at('a', 4), 1, null, lookup)).toBeNull()
  })

  it('steps inside a range, then crosses to the neighbouring entry', () => {
    const run = { queue, pos: 1 }

    expect(stepTarget(at('b', 1), 1, run, lookup)).toEqual(at('b', 2))
    expect(stepTarget(at('b', 2), 1, run, lookup)).toEqual(at('c', 4))
    expect(stepTarget(at('b', 0), -1, run, lookup)).toEqual(at('a', 1))
  })

  it('goes back to the last slide of a range and stops at the ends', () => {
    expect(stepTarget(at('c', 4), -1, { queue, pos: 2 }, lookup)).toEqual(at('b', 2))
    expect(stepTarget(at('c', 4), 1, { queue, pos: 2 }, lookup)).toBeNull()
  })
})

describe('placeIn', () => {
  it('says where the hall is inside a range, and nothing for a single slide', () => {
    const range = entry(1, at('a', 1), 4)

    expect(placeIn(at('a', 3), range, lookup)).toEqual({ n: 3, of: 4, noun: 'slide' })
    expect(placeIn(at('b', 3), range, lookup)).toBeNull()
    expect(placeIn(at('a', 1), entry(2, at('a', 1)), lookup)).toBeNull()
  })
})
