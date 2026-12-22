import { describe, expect, it } from 'vitest'

import { createPresenterSessionState } from './presenter-state'
import type { PresenterQueueEntry, PresenterSessionState } from './presenter-state'
import { getSelectionElsewhereNote } from './selection-elsewhere-note'
import { isSelectionOnAir } from './presenter-live'

function queueEntry(id: string, contentId: string): PresenterQueueEntry {
  return { id, contentId, contentKind: 'quran_verse', title: contentId }
}

function build(overrides: Partial<PresenterSessionState>): PresenterSessionState {
  return {
    ...createPresenterSessionState({ selectedContentId: 'quran:2:262' }),
    queue: [queueEntry('q1', 'quran:2:255'), queueEntry('q3', 'quran:2:262')],
    ...overrides,
  }
}

describe('getSelectionElsewhereNote', () => {
  it('says so when a Queue row is on air and the Library shows the same slide', () => {
    const state = build({
      mode: 'source-browse',
      live: { contentId: 'quran:2:262', mode: 'playlist', queueEntryId: 'q3' },
    })

    expect(isSelectionOnAir(state)).toBe(false)
    expect(getSelectionElsewhereNote(state)).toBe(
      'Already on air from a Queue row. Enter presents it from the Library.',
    )
  })

  it('says so when the Library is on air and a Queue row holds the same slide', () => {
    const state = build({
      mode: 'playlist',
      activeIndex: 1,
      live: { contentId: 'quran:2:262', mode: 'source-browse' },
    })

    expect(getSelectionElsewhereNote(state)).toBe(
      'Already on air from the Library. Enter presents it from this row.',
    )
  })

  it('stays silent when the selection is the live entry, another slide, or blanked', () => {
    const live = build({
      mode: 'playlist',
      activeIndex: 1,
      live: { contentId: 'quran:2:262', mode: 'playlist', queueEntryId: 'q3' },
    })

    expect(getSelectionElsewhereNote(live)).toBeNull()
    expect(
      getSelectionElsewhereNote({
        ...live,
        live: { contentId: 'quran:2:255', mode: 'playlist', queueEntryId: 'q1' },
      }),
    ).toBeNull()
    expect(
      getSelectionElsewhereNote({ ...live, blanked: true, mode: 'source-browse' }),
    ).toBeNull()
  })
})
