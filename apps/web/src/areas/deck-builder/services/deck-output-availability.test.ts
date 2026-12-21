import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import { createContentItemsFromDeckSetDraft, parseDeckSetDraft } from './deck-builder'
import { deckValidationSamples } from './deck-samples'
import { getDeckLiveBlockReason } from './deck-output-availability'
import { createLocalDeckLibrary } from './local-deck-library'

function createSampleDraft() {
  return parseDeckSetDraft(deckValidationSamples[0]?.rawText ?? '', {
    id: 'sample:fatimiyyah-noha',
    now: new Date('2026-06-21T00:00:00.000Z'),
  }).draft
}

describe('getDeckLiveBlockReason', () => {
  it('blocks a set the output window cannot load from local storage', () => {
    const items = createContentItemsFromDeckSetDraft(createSampleDraft())

    expect(getDeckLiveBlockReason(createMemoryStorage(), items)).toMatch(/output window/i)
  })

  it('blocks a set that is only partly in the local library', () => {
    const draft = createSampleDraft()
    const items = createContentItemsFromDeckSetDraft(draft)
    const storage = createMemoryStorage()

    createLocalDeckLibrary(storage).save(draft)

    const extraItem = { ...items[0]!, id: 'deck:other:slide:01' }

    expect(getDeckLiveBlockReason(storage, [...items, extraItem])).not.toBeNull()
  })

  it('allows a set saved to the local library the output reads', () => {
    const draft = createSampleDraft()
    const items = createContentItemsFromDeckSetDraft(draft)
    const storage = createMemoryStorage()

    createLocalDeckLibrary(storage).save(draft)

    expect(getDeckLiveBlockReason(storage, items)).toBeNull()
  })

  it('blocks when browser storage is unavailable', () => {
    const items = createContentItemsFromDeckSetDraft(createSampleDraft())

    expect(getDeckLiveBlockReason(null, items)).not.toBeNull()
  })

  it('words the refusal for adding to the playlist differently from presenting', () => {
    const items = createContentItemsFromDeckSetDraft(createSampleDraft())

    expect(
      getDeckLiveBlockReason(createMemoryStorage(), items, 'add-to-playlist'),
    ).toMatch(/not added to the playlist/i)
    expect(getDeckLiveBlockReason(createMemoryStorage(), items)).toMatch(/not sent live/i)
  })
})
