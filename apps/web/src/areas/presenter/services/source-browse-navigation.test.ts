import { describe, expect, it } from 'vitest'

import {
  createZiyaratAshuraFixtures,
  quranFixtureChapters,
  quranFixtureVerses,
  quranVerseToContentItem,
} from '@wilayah/data'
import type { ContentItem } from '@wilayah/domain'

import {
  getNextSourceBrowseContentId,
  getPreviousSourceBrowseContentId,
  getSequentialSourceBrowseContentId,
} from './source-browse-navigation'
import { corpusItemToPresenterContentItem } from './corpus-presenter-adapter'
import { createPhaseOneQuranLibraryFromItems } from './phase-one-content'

const quranItems = quranFixtureVerses.map((verse) =>
  quranVerseToContentItem(verse, { now: '2026-06-20T00:00:00.000Z' }),
)
const ziyaratItems: readonly ContentItem[] = [
  createSequenceItem('ziyarat:ashura:passage:001', 'Line 1', 'ziyarat:ashura', '001'),
  createSequenceItem('ziyarat:ashura:passage:002', 'Line 2', 'ziyarat:ashura', '002'),
  createSequenceItem(
    'ziyarat:ashura:passage:003',
    'Instruction 3',
    'ziyarat:ashura',
    '003',
  ),
]
const library = {
  items: [...quranItems, ...ziyaratItems],
  quran: createPhaseOneQuranLibraryFromItems(quranItems, quranFixtureChapters),
}
const realZiyaratItems = createZiyaratAshuraFixtures().map((item) =>
  corpusItemToPresenterContentItem(item),
)
const realLibrary = {
  items: [...quranItems, ...realZiyaratItems],
  quran: createPhaseOneQuranLibraryFromItems(quranItems, quranFixtureChapters),
}

describe('source Browse navigation', () => {
  it('preserves Quran-specific navigation including virtual Bismillah', () => {
    expect(getNextSourceBrowseContentId('quran:bismillah:112', library)).toBe(
      'quran:112:1',
    )
    expect(getPreviousSourceBrowseContentId('quran:112:1', library)).toBe(
      'quran:bismillah:112',
    )
  })

  it('advances through the current non-Quran source sequence', () => {
    expect(getNextSourceBrowseContentId('ziyarat:ashura:passage:001', library)).toBe(
      'ziyarat:ashura:passage:002',
    )
    expect(getNextSourceBrowseContentId('ziyarat:ashura:passage:002', library)).toBe(
      'ziyarat:ashura:passage:003',
    )
    expect(getPreviousSourceBrowseContentId('ziyarat:ashura:passage:003', library)).toBe(
      'ziyarat:ashura:passage:002',
    )
  })

  it('stays on sequence boundaries instead of jumping into playlists or Quran', () => {
    expect(getPreviousSourceBrowseContentId('ziyarat:ashura:passage:001', library)).toBe(
      'ziyarat:ashura:passage:001',
    )
    expect(getNextSourceBrowseContentId('ziyarat:ashura:passage:003', library)).toBe(
      'ziyarat:ashura:passage:003',
    )
  })

  it('keeps ordered Ziyarat instructions in the Browse sequence', () => {
    expect(getNextSourceBrowseContentId('ziyarat:ashura:passage:132', realLibrary)).toBe(
      'ziyarat:ashura:passage:133',
    )
    expect(getNextSourceBrowseContentId('ziyarat:ashura:passage:133', realLibrary)).toBe(
      'ziyarat:ashura:passage:134',
    )
    expect(
      getPreviousSourceBrowseContentId('ziyarat:ashura:passage:134', realLibrary),
    ).toBe('ziyarat:ashura:passage:133')
  })

  it('does not jump across sparse cached source results', () => {
    const sparseLibrary = {
      ...library,
      items: [
        ...quranItems,
        createSequenceItem('dua:kumayl:passage:025', 'Line 25', 'dua:kumayl', '025'),
        createSequenceItem('dua:kumayl:passage:158', 'Line 158', 'dua:kumayl', '158'),
      ],
    }

    expect(getNextSourceBrowseContentId('dua:kumayl:passage:025', sparseLibrary)).toBe(
      'dua:kumayl:passage:025',
    )
    expect(
      getPreviousSourceBrowseContentId('dua:kumayl:passage:158', sparseLibrary),
    ).toBe('dua:kumayl:passage:158')
  })

  it('orders long numeric passage sequences past 999', () => {
    const jawshanLibrary = {
      ...library,
      items: [
        ...quranItems,
        createSequenceItem(
          'dua:jawshan-kabeer:passage:999',
          'Line 999',
          'dua:jawshan-kabeer',
          '999',
        ),
        createSequenceItem(
          'dua:jawshan-kabeer:passage:1000',
          'Line 1000',
          'dua:jawshan-kabeer',
          '1000',
        ),
        createSequenceItem(
          'dua:jawshan-kabeer:passage:1001',
          'Line 1001',
          'dua:jawshan-kabeer',
          '1001',
        ),
      ],
    }

    expect(
      getNextSourceBrowseContentId('dua:jawshan-kabeer:passage:999', jawshanLibrary),
    ).toBe('dua:jawshan-kabeer:passage:1000')
    expect(
      getPreviousSourceBrowseContentId('dua:jawshan-kabeer:passage:1000', jawshanLibrary),
    ).toBe('dua:jawshan-kabeer:passage:999')
  })

  it('finds the real neighbour when an item is in the list twice, as a fetched copy is', () => {
    const copy = ziyaratItems[1]!
    const twice = { ...library, items: [...library.items, copy] }

    expect(getNextSourceBrowseContentId(copy.id, twice)).toBe(
      'ziyarat:ashura:passage:003',
    )
    expect(getPreviousSourceBrowseContentId(copy.id, twice)).toBe(
      'ziyarat:ashura:passage:001',
    )
  })

  it('derives neighboring ids for hadith as well as passages', () => {
    const hadith = 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:6'

    expect(getSequentialSourceBrowseContentId(hadith, 1)).toBe(
      'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:7',
    )
    expect(getSequentialSourceBrowseContentId(hadith, -1)).toBe(
      'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:5',
    )
  })

  it('derives neighboring corpus passage ids for on-demand hydration', () => {
    expect(getSequentialSourceBrowseContentId('dua:kumayl:passage:025', 1)).toBe(
      'dua:kumayl:passage:026',
    )
    expect(getSequentialSourceBrowseContentId('dua:kumayl:passage:001', -1)).toBeNull()
    expect(
      getSequentialSourceBrowseContentId('dua:jawshan-kabeer:passage:1000', -1),
    ).toBe('dua:jawshan-kabeer:passage:999')
  })
})

function createSequenceItem(
  id: string,
  title: string,
  sequenceId: string,
  sortKey: string,
): ContentItem {
  return {
    id,
    kind: 'ziyarat',
    title,
    segments: [],
    source: {
      sourceKind: 'duas_org',
      label: 'Ziyarat Ashura',
      sourceId: id,
    },
    tags: [],
    moderationState: 'review_pending',
    createdAt: '2026-06-21T00:00:00.000Z',
    updatedAt: '2026-06-21T00:00:00.000Z',
    sequence: {
      id: sequenceId,
      sortKey,
    },
  }
}
