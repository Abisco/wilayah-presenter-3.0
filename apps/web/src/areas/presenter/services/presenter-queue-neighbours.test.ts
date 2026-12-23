import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  createQueueEntryId,
  getQueueNeighbourContent,
  parsePresenterSessionState,
  selectQueueIndex,
} from './index'
import type { PresenterSessionState } from './index'

function notice(id: string): ContentItem {
  return {
    id,
    kind: 'announcement',
    title: id,
    segments: [
      createTextSegment({ id: `${id}:p`, role: 'primary', text: id, language: 'en' }),
    ],
    source: { sourceKind: 'manual', label: 'Manual local entry' },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-26T18:00:00.000Z',
    updatedAt: '2026-06-26T18:00:00.000Z',
  }
}

const verseEntry = (id: string, contentId: string) => ({
  id,
  contentId,
  contentKind: 'quran_verse' as const,
  title: contentId,
})
const nothing = () => null

function queued(entries: Parameters<typeof addQueueEntry>[1][], index: number) {
  return selectQueueIndex(
    entries.reduce(addQueueEntry, createPresenterSessionState()),
    index,
  )
}

describe('Queue neighbours', () => {
  it('names the next row even when it holds the same verse as the selection', () => {
    const state = queued(
      [
        verseEntry('a', 'quran:2:255'),
        verseEntry('b', 'quran:2:255'),
        verseEntry('c', 'quran:2:260'),
      ],
      0,
    )
    const lookup = (contentId: string) =>
      contentId === 'quran:2:255' ? notice('x') : null

    expect(getQueueNeighbourContent(state, 1, lookup)?.id).toBe('x')
    expect(getQueueNeighbourContent(state, -1, lookup)).toBeNull()
  })

  it('has no neighbour past either end, and none outside the Queue', () => {
    const state = queued(
      [verseEntry('a', 'quran:2:255'), verseEntry('b', 'quran:2:260')],
      1,
    )
    const library: PresenterSessionState = { ...state, mode: 'source-browse' }

    expect(getQueueNeighbourContent(state, 1, () => notice('x'))).toBeNull()
    expect(getQueueNeighbourContent(library, -1, () => notice('x'))).toBeNull()
  })

  it("prefers the row's own copy to a lookup, which cannot rebuild custom content", () => {
    const parking = notice('announcement:parking')
    const state = queued(
      [
        createQueueEntryFromContent(parking, { id: 'a' }),
        createQueueEntryFromContent(notice('announcement:wudu'), { id: 'b' }),
        createQueueEntryFromContent(notice('announcement:dua'), { id: 'c' }),
      ],
      1,
    )

    expect(getQueueNeighbourContent(state, -1, nothing)?.id).toBe(parking.id)
    expect(getQueueNeighbourContent(state, 1, nothing)?.id).toBe('announcement:dua')
  })

  it('still has the custom content after a save and reload of the session', () => {
    const state = queued(
      [
        createQueueEntryFromContent(notice('announcement:a'), { id: 'a' }),
        createQueueEntryFromContent(notice('announcement:b'), { id: 'b' }),
        createQueueEntryFromContent(notice('announcement:c'), { id: 'c' }),
      ],
      1,
    )
    const reloaded = parsePresenterSessionState(
      JSON.parse(JSON.stringify({ version: 6, state })),
    )

    expect(reloaded.mode).toBe('playlist')
    expect(getQueueNeighbourContent(reloaded, -1, nothing)?.id).toBe('announcement:a')
    expect(getQueueNeighbourContent(reloaded, 1, nothing)?.id).toBe('announcement:c')
  })
})

describe('createQueueEntryId', () => {
  it('is unique for two Adds of the same content in the same millisecond', () => {
    const ids = [1, 2, 3].map(() => createQueueEntryId('quran:2:255', 1_000))

    expect(new Set(ids).size).toBe(3)
    expect(ids[0]).toContain('quran:2:255')
  })
})
