import { describe, expect, it } from 'vitest'

import { createMemoryStorage } from '../../../lib/browser-storage'
import { parseDeckSetDraft } from './deck-builder'
import { deckValidationSamples } from './deck-samples'
import {
  createContentItemsFromLocalDeckDrafts,
  createLocalDeckLibrary,
  localDeckLibraryStorageKey,
  readLocalDeckSetDrafts,
  reconcileLocalDecks,
  searchLocalDeckDrafts,
  writeLocalDeckSetDrafts,
} from './local-deck-library'

const firstNow = new Date('2026-06-21T12:00:00.000Z')
const secondNow = new Date('2026-06-21T13:00:00.000Z')

describe('local deck library', () => {
  it('saves, updates, lists, removes, and clears local deck drafts', () => {
    const storage = createMemoryStorage()
    const library = createLocalDeckLibrary(storage)
    const draft = createSampleDraft('sample:fatimiyyah-noha', 0, firstNow)

    const savedDraft = library.save(draft, { now: firstNow })

    expect(library.list()).toEqual([savedDraft])

    const updatedDraft = library.save(
      {
        ...savedDraft,
        title: 'Updated Fatimiyyah Noha',
      },
      { now: secondNow },
    )

    expect(updatedDraft.createdAt).toBe(firstNow.toISOString())
    expect(updatedDraft.updatedAt).toBe(secondNow.toISOString())
    expect(library.list()).toEqual([updatedDraft])

    library.remove(updatedDraft.id)

    expect(library.list()).toEqual([])

    library.save(draft, { now: firstNow })
    library.clear()

    expect(library.list()).toEqual([])
  })

  it('stores newest saved decks first and skips malformed records', () => {
    const storage = createMemoryStorage()
    const firstDraft = createSampleDraft('sample:fatimiyyah-noha', 0, firstNow)
    const secondDraft = createSampleDraft('sample:karbala-marshiya', 1, secondNow)

    writeLocalDeckSetDrafts(storage, [firstDraft, secondDraft])
    storage.setItem(
      localDeckLibraryStorageKey,
      JSON.stringify([
        { id: 'bad', schemaVersion: 1 },
        secondDraft,
        {
          ...firstDraft,
          sections: [],
        },
        firstDraft,
      ]),
    )

    expect(readLocalDeckSetDrafts(storage).map((draft) => draft.id)).toEqual([
      secondDraft.id,
      firstDraft.id,
    ])
  })

  it('searches saved decks by title, tags, slide text, and chorus text', () => {
    const drafts = [
      createSampleDraft('sample:fatimiyyah-noha', 0, firstNow),
      createSampleDraft('sample:karbala-marshiya', 1, secondNow),
    ]

    expect(searchLocalDeckDrafts('Fatimiyyah', drafts)).toMatchObject([
      {
        draft: {
          id: 'sample:fatimiyyah-noha',
        },
        matchedFields: ['title', 'tag'],
      },
    ])
    expect(searchLocalDeckDrafts('loyalty kept speaking', drafts)).toMatchObject([
      {
        draft: {
          id: 'sample:karbala-marshiya',
        },
        matchedFields: ['slide'],
      },
    ])
    expect(searchLocalDeckDrafts('our hearts remember', drafts)).toMatchObject([
      {
        draft: {
          id: 'sample:fatimiyyah-noha',
        },
        matchedFields: ['chorus'],
      },
    ])
    expect(searchLocalDeckDrafts('Imam Hussain', drafts)).toMatchObject([
      {
        draft: {
          id: 'sample:karbala-marshiya',
        },
        matchedFields: ['tag'],
      },
    ])
  })

  it('exposes compiled presenter content items for saved decks', () => {
    const storage = createMemoryStorage()
    const library = createLocalDeckLibrary(storage)
    const draft = createSampleDraft('sample:matam-response', 2, firstNow)

    library.save(draft, { now: firstNow })

    expect(library.listContentItems()).toEqual(
      createContentItemsFromLocalDeckDrafts([draft]),
    )
    expect(library.listContentItems().map((item) => item.sequence?.sortKey)).toEqual([
      '0001',
      '0002',
      '0003',
      '0004',
    ])
  })
})

function createSampleDraft(id: string, sampleIndex: number, now: Date) {
  const sample = deckValidationSamples[sampleIndex]

  if (!sample) {
    throw new Error(`Missing deck validation sample ${sampleIndex}.`)
  }

  return parseDeckSetDraft(sample.rawText, {
    id,
    now,
  }).draft
}

describe('reconcileLocalDecks', () => {
  const kept = createSampleDraft('deck:kept', 0, firstNow)
  const rewritten = { ...kept, title: 'Rewritten elsewhere' }
  const added = createSampleDraft('deck:added', 1, firstNow)

  it('gains a set another window added', () => {
    expect(reconcileLocalDecks([kept], [kept, added])).toEqual([kept, added])
  })

  it('never loses or rewrites a set it already loaded', () => {
    expect(reconcileLocalDecks([kept], [rewritten, added])).toEqual([kept, added])
    expect(reconcileLocalDecks([kept], [])).toEqual([kept])
  })
})
