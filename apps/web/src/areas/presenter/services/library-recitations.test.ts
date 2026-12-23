import { describe, expect, it } from 'vitest'

import {
  createContentItemsFromDeckSetDraft,
  deckValidationSamples,
  parseDeckSetDraft,
} from '../../deck-builder/services'
import {
  getRecitationSetOfContentId,
  groupRecitationSets,
  isCreatedSlideContentId,
  mergeById,
} from './library-recitations'

function itemsOf(id: string, sample = 0, now = '2026-06-21T00:00:00.000Z') {
  const { draft } = parseDeckSetDraft(deckValidationSamples[sample]?.rawText ?? '', {
    id,
    now: new Date(now),
  })

  return createContentItemsFromDeckSetDraft(draft)
}

describe('grouping created slides into recitation sets', () => {
  const older = itemsOf('deck:older', 0, '2026-06-01T00:00:00.000Z')
  const newer = itemsOf('deck:newer', 1, '2026-06-20T00:00:00.000Z')

  it('makes one set per deck, newest first, with every slide in order', () => {
    const sets = groupRecitationSets([...older, ...newer])

    expect(sets.map((set) => set.id)).toEqual(['deck:newer', 'deck:older'])
    expect(sets[1]?.slides).toHaveLength(older.length)
    expect(sets[1]?.slides.map((slide) => slide.id)).toEqual(older.map((item) => item.id))
    expect(sets[0]?.title).toBe(newer[0]?.source.workLabel)
  })

  it('counts a slide held by two sources once', () => {
    const sets = groupRecitationSets([...older, ...older, ...newer])

    expect(sets.find((set) => set.id === 'deck:older')?.slides).toHaveLength(older.length)
  })

  it('ignores anything that is not a created slide', () => {
    const verse = { id: 'quran:2:255', kind: 'quran_verse', sequence: undefined } as never

    expect(groupRecitationSets([verse])).toEqual([])
    expect(groupRecitationSets([])).toEqual([])
  })

  it('finds the set a slide belongs to', () => {
    const sets = groupRecitationSets([...older, ...newer])

    expect(getRecitationSetOfContentId(sets, older[1]!.id)?.id).toBe('deck:older')
    expect(getRecitationSetOfContentId(sets, 'quran:2:255')).toBeNull()
  })
})

describe('merging lists by id', () => {
  it('keeps the first copy and the order of the sources', () => {
    const a = itemsOf('deck:a')
    const copy = { ...a[0]!, title: 'Other copy' }
    const merged = mergeById(a, [copy])

    expect(merged).toHaveLength(a.length)
    expect(merged[0]?.title).toBe(a[0]?.title)
  })
})

describe('created slide ids', () => {
  it('matches local and cloud set ids and nothing else', () => {
    expect(isCreatedSlideContentId('deck:abc:def:slide:01')).toBe(true)
    expect(isCreatedSlideContentId('0a0b0c0d-1111-4222-8333-444455556666:slide:12')).toBe(
      true,
    )
    expect(isCreatedSlideContentId('hadith:thaqalayn:al-kafi:hadith:1')).toBe(false)
    expect(isCreatedSlideContentId('quran:2:255')).toBe(false)
  })
})
