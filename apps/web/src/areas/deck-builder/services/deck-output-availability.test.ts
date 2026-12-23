import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import { createContentItemsFromDeckSetDraft, parseDeckSetDraft } from './deck-builder'
import { serializeDeckSetDraftForEditing } from './deck-editing-text'
import { deckValidationSamples } from './deck-samples'
import {
  getDeckLiveBlockReason,
  getDeckSelectionBlockReason,
  getDeckSetBlockReason,
} from './deck-output-availability'
import { createLocalDeckLibrary } from './local-deck-library'

function createSampleDraft() {
  return parseDeckSetDraft(deckValidationSamples[0]?.rawText ?? '', {
    id: 'deck:sample:fatimiyyah-noha',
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

  it('words the refusal for adding to the Queue differently from presenting', () => {
    const items = createContentItemsFromDeckSetDraft(createSampleDraft())

    expect(
      getDeckLiveBlockReason(createMemoryStorage(), items, 'add-to-playlist'),
    ).toMatch(/not added to the Queue/i)
    expect(getDeckLiveBlockReason(createMemoryStorage(), items)).toMatch(/not sent live/i)
  })
})

describe('getDeckSelectionBlockReason', () => {
  const items = createContentItemsFromDeckSetDraft(createSampleDraft())

  it('blocks a selected slide of a set the output cannot load, and says the preview is safe', () => {
    expect(getDeckSelectionBlockReason(createMemoryStorage(), items[0]!)).toMatch(
      /preview only/i,
    )
    expect(getDeckSelectionBlockReason(null, items[0]!)).not.toBeNull()
  })

  it('fits the two-line status card', () => {
    expect(
      getDeckSelectionBlockReason(createMemoryStorage(), items[0]!)?.length,
    ).toBeLessThanOrEqual(50)
  })

  it('allows a slide the output can load from the local library', () => {
    const storage = createMemoryStorage()

    createLocalDeckLibrary(storage).save(createSampleDraft())

    expect(getDeckSelectionBlockReason(storage, items[0]!)).toBeNull()
  })

  it('leaves anything that is not a set slide alone', () => {
    const verse = { id: 'quran:2:255', kind: 'quran_verse' } as never
    const hadith = { id: 'hadith:thaqalayn:al-kafi:1', kind: 'hadith' } as never

    expect(getDeckSelectionBlockReason(null, verse)).toBeNull()
    expect(getDeckSelectionBlockReason(null, hadith)).toBeNull()
    expect(getDeckSelectionBlockReason(null, null)).toBeNull()
  })
})

describe('a set whose words differ from the copy the output holds', () => {
  const draft = createSampleDraft()
  const items = createContentItemsFromDeckSetDraft(draft)
  const edited = items.map((item, index) =>
    index === 0
      ? {
          ...item,
          segments: item.segments.map((segment) => ({
            ...segment,
            text: `${segment.text} edited`,
          })),
        }
      : item,
  )

  it('does not mistake a set opened for editing and parsed again for an edit', () => {
    const storage = createMemoryStorage()

    createLocalDeckLibrary(storage).save(draft)

    const reparsed = parseDeckSetDraft(serializeDeckSetDraftForEditing(draft), {
      id: draft.id,
    }).draft

    expect(
      getDeckLiveBlockReason(storage, createContentItemsFromDeckSetDraft(reparsed)),
    ).toBeNull()
  })

  it('refuses to present it, with a reason that says the text differs', () => {
    const storage = createMemoryStorage()

    createLocalDeckLibrary(storage).save(draft)

    expect(getDeckLiveBlockReason(storage, edited)).toMatch(/differs/i)
    expect(getDeckLiveBlockReason(storage, items)).toBeNull()
  })

  it('refuses the edited slide as a selection and keeps the status line short', () => {
    const storage = createMemoryStorage()

    createLocalDeckLibrary(storage).save(draft)

    const reason = getDeckSelectionBlockReason(storage, edited[0]!)

    expect(reason).toMatch(/different text/i)
    expect(reason!.length).toBeLessThanOrEqual(50)
    expect(getDeckSelectionBlockReason(storage, edited[1]!)).toBeNull()
  })

  it('refuses the set as a whole', () => {
    const storage = createMemoryStorage()

    createLocalDeckLibrary(storage).save(draft)

    expect(getDeckSetBlockReason(storage, edited)).not.toBeNull()
  })
})

describe('getDeckSetBlockReason', () => {
  const items = createContentItemsFromDeckSetDraft(createSampleDraft())

  it('blocks a set when any slide is missing from the library the output reads', () => {
    const storage = createMemoryStorage()

    expect(getDeckSetBlockReason(storage, items)).toMatch(/only previews/i)

    createLocalDeckLibrary(storage).save(createSampleDraft())

    expect(getDeckSetBlockReason(storage, items)).toBeNull()
    expect(
      getDeckSetBlockReason(storage, [...items, { ...items[0]!, id: 'deck:x:slide:01' }]),
    ).not.toBeNull()
  })
})
