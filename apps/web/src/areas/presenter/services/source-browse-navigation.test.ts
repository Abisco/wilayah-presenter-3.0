import { describe, expect, it } from 'vitest'

import {
  quranFixtureChapters,
  quranFixtureVerses,
  quranVerseToContentItem,
} from '@wilayah/data'
import type { ContentItem } from '@wilayah/domain'

import {
  getNextSourceBrowseContentId,
  getPreviousSourceBrowseContentId,
} from './source-browse-navigation'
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
