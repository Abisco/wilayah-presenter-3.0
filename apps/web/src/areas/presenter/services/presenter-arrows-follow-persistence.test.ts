import { describe, expect, it } from 'vitest'

import {
  applyPresenterSessionAction,
  parsePresenterSessionState,
  restorePresenterSessionState,
  savePresenterSessionState,
} from './index'
import type { PresenterSessionState, PresenterSourceNavigation } from './index'
import { createMemoryStorage } from '../../../lib/browser-storage'

const navigation: PresenterSourceNavigation = {
  getNextContentId: (contentId) => `${contentId}+library`,
  getPreviousContentId: (contentId) => `${contentId}-library`,
}

const queue = [
  { id: 'queue:a', contentId: 'quran:2:255', contentKind: 'quran_verse', title: 'A' },
  { id: 'queue:b', contentId: 'quran:36:1', contentKind: 'quran_verse', title: 'B' },
]

function nextContentId(state: PresenterSessionState) {
  return applyPresenterSessionAction(
    state,
    { type: 'step', direction: 'next', navigation },
    () => null,
  ).selectedContentId
}

// The mode field is internal now: nothing in the UI sets it, but every stored session has
// it, and an open console from before this build keeps writing it until it is reloaded.
describe('a stored mode keeps deciding which list the arrows follow', () => {
  it.each([5, 6])(
    'follows the Queue for a stored version %i playlist session',
    (version) => {
      const state = parsePresenterSessionState({
        version,
        state: {
          mode: 'playlist',
          queue,
          activeIndex: 0,
          selectedContentId: 'quran:2:255',
          browseContentId: 'quran:1:1',
          display: {},
        },
      })

      expect(state.mode).toBe('playlist')
      expect(nextContentId(state)).toBe('quran:36:1')
    },
  )

  it.each([5, 6])(
    'follows the Library for a stored version %i source-browse session with a Queue',
    (version) => {
      const state = parsePresenterSessionState({
        version,
        state: {
          mode: 'source-browse',
          queue,
          activeIndex: 0,
          selectedContentId: 'quran:1:1',
          browseContentId: 'quran:1:1',
          display: {},
        },
      })

      expect(state.mode).toBe('source-browse')
      expect(nextContentId(state)).toBe('quran:1:1+library')
    },
  )

  it('keeps what was on air, with its Queue row, when a version 6 playlist session reloads', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        mode: 'playlist',
        queue,
        activeIndex: 1,
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:1:1',
        live: {
          contentId: 'quran:2:255',
          mode: 'playlist',
          queueEntryId: 'queue:a',
        },
        blanked: true,
        display: {},
      },
    })

    expect(state.live).toEqual({
      contentId: 'quran:2:255',
      mode: 'playlist',
      queueEntryId: 'queue:a',
    })
    expect(state.blanked).toBe(true)
    expect(state.selectedContentId).toBe('quran:36:1')
  })

  it('hands the arrows to the Library when the stored Queue has no readable rows', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        mode: 'playlist',
        queue: [{ id: 'queue:bad' }],
        activeIndex: 0,
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:1:1',
        live: { contentId: 'quran:36:1', mode: 'playlist' },
        display: {},
      },
    })

    expect(state.mode).toBe('source-browse')
    expect(state.selectedContentId).toBe('quran:36:1')
    expect(state.live).toMatchObject({ contentId: 'quran:36:1' })
    expect(nextContentId(state)).toBe('quran:36:1+library')
  })

  it.each([5, 6])(
    'never steps a stored version %i hall to a stale browse position',
    (version) => {
      const base = {
        mode: 'playlist',
        queue,
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:2:102',
        display: {},
      }
      const followed = parsePresenterSessionState({
        version,
        state: { ...base, activeIndex: 1 },
      })
      const mismatched = parsePresenterSessionState({
        version,
        state: { ...base, activeIndex: 0 },
      })

      expect(followed.mode).toBe('playlist')
      expect(nextContentId(followed)).toBe('quran:36:1')
      expect(mismatched.mode).toBe('source-browse')
      expect(mismatched.selectedContentId).toBe('quran:36:1')
      expect(mismatched.browseContentId).toBe('quran:36:1')
      expect(nextContentId(mismatched)).toBe('quran:36:1+library')
    },
  )

  it('steps the Queue from a stored row index, whatever the browse anchor was', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        mode: 'playlist',
        queue: [...queue, { ...queue[0], id: 'queue:c', contentId: 'quran:2:262' }],
        activeIndex: 1,
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:2:102',
        live: { contentId: 'quran:36:1', mode: 'playlist', queueEntryId: 'queue:b' },
        display: {},
      },
    })

    expect(nextContentId(state)).toBe('quran:2:262')
  })

  it('gives the same answer after a save and a restore', () => {
    const storage = createMemoryStorage()
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        mode: 'playlist',
        queue,
        activeIndex: 0,
        selectedContentId: 'quran:2:255',
        browseContentId: 'quran:1:1',
        display: {},
      },
    })

    savePresenterSessionState(storage, state)

    expect(restorePresenterSessionState(storage)).toEqual(state)
  })
})
