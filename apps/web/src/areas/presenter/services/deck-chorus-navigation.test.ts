import { describe, expect, it } from 'vitest'

import {
  createContentItemsFromDeckSetDraft,
  deckValidationSamples,
  parseDeckSetDraft,
} from '../../deck-builder'
import { getDeckChorusTarget, isDeckChorusContent } from './deck-chorus-navigation'

describe('deck chorus navigation', () => {
  it('finds the next chorus in a created set sequence', () => {
    const items = createSampleDeckItems()

    expect(items.map((item) => item.title)).toEqual([
      'Fatimiyyah Noha Validation Sample · Chorus 1',
      'Fatimiyyah Noha Validation Sample · Verse 1 2',
      'Fatimiyyah Noha Validation Sample · Chorus 3',
      'Fatimiyyah Noha Validation Sample · Verse 2 4',
    ])

    expect(getDeckChorusTarget(items[1] ?? null, items)?.id).toBe(items[2]?.id)
  })

  it('wraps to the first chorus when no later chorus exists', () => {
    const items = createSampleDeckItems()

    expect(getDeckChorusTarget(items[3] ?? null, items)?.id).toBe(items[0]?.id)
  })

  it('does not offer a chorus target while the live item is already a chorus', () => {
    const items = createSampleDeckItems()

    expect(isDeckChorusContent(items[0] ?? null)).toBe(true)
    expect(getDeckChorusTarget(items[0] ?? null, items)).toBeNull()
  })
})

function createSampleDeckItems() {
  const sample = deckValidationSamples[0]

  if (!sample) {
    throw new Error('Missing deck validation sample.')
  }

  const draft = parseDeckSetDraft(sample.rawText, {
    id: 'deck:sample:fatimiyyah-noha',
    now: new Date('2026-06-21T00:00:00.000Z'),
  }).draft

  return createContentItemsFromDeckSetDraft(draft)
}
