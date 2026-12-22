import { describe, expect, it } from 'vitest'

import {
  blank,
  createPresenterSessionState,
  parsePresenterSessionState,
  present,
  resolveOnAirOutputLook,
  restorePresenterSessionState,
  savePresenterSessionState,
  select,
} from './index'
import type { PresenterQueueEntry } from './index'
import { createMemoryStorage } from '../../../lib/browser-storage'
import { createActiveTimerAnnouncement } from './presenter-persistence-fixtures'

const quranEntry: PresenterQueueEntry = {
  id: 'queue:quran:17:80',
  contentId: 'quran:17:80',
  contentKind: 'quran_verse',
  title: 'Al-Isra 17:80',
  sourceLabel: "Qur'an 17:80, Ali Quli Qara'i English translation",
}

describe('presenter session live pointer persistence', () => {
  const olderVersions = [1, 2, 3, 4, 5]

  it.each(olderVersions)(
    'loads a version %i session with the selection still on air, never a blank hall',
    (version) => {
      const state = parsePresenterSessionState({
        version,
        state: {
          mode: 'source-browse',
          selectedContentId: 'quran:36:1',
          browseContentId: 'quran:36:1',
          display: {},
        },
      })

      expect(state.live).toEqual({ contentId: 'quran:36:1', mode: 'source-browse' })
    },
  )

  it('puts a stored version 5 playlist entry and its timer snapshot on air', () => {
    const activeContentSnapshot = createActiveTimerAnnouncement()
    const state = parsePresenterSessionState({
      version: 5,
      state: {
        mode: 'playlist',
        activeIndex: 0,
        queue: [
          {
            id: 'queue:timer',
            contentId: activeContentSnapshot.id,
            contentKind: 'announcement',
            title: activeContentSnapshot.title,
          },
        ],
        selectedContentId: activeContentSnapshot.id,
        activeContentSnapshot,
        display: {},
      },
    })

    expect(state.live).toMatchObject({
      contentId: activeContentSnapshot.id,
      mode: 'playlist',
      queueEntryId: 'queue:timer',
      contentSnapshot: { id: activeContentSnapshot.id },
    })
  })

  it('keeps the present-now look a version 5 session had on air', () => {
    const state = parsePresenterSessionState({
      version: 5,
      state: {
        mode: 'source-browse',
        selectedContentId: 'announcement:parking',
        browseContentId: 'quran:1:1',
        temporaryOutputLook: 'full',
        display: { outputLook: 'lower-third' },
      },
    })

    expect(resolveOnAirOutputLook(state)).toEqual({ look: 'full', source: 'present-now' })
  })

  it('loads a session that has no usable content as the default item on air', () => {
    expect(parsePresenterSessionState({ version: 5, state: {} }).live).toEqual({
      contentId: 'quran:1:1',
      mode: 'source-browse',
    })
    expect(parsePresenterSessionState('garbage').live?.contentId).toBe('quran:1:1')
  })

  it('round-trips a selection that differs from what is on air', () => {
    const storage = createMemoryStorage()
    const onAir = present(
      select(createPresenterSessionState(), { kind: 'source', contentId: 'quran:36:1' }),
    )
    const state = select(onAir, { kind: 'source', contentId: 'quran:2:255' })

    savePresenterSessionState(storage, state)
    const restored = restorePresenterSessionState(storage)

    expect(restored.selectedContentId).toBe('quran:2:255')
    expect(restored.live?.contentId).toBe('quran:36:1')
  })

  it('round-trips an explicit nothing-on-air session without putting the selection on air', () => {
    const storage = createMemoryStorage()

    savePresenterSessionState(storage, { ...createPresenterSessionState(), live: null })

    expect(restorePresenterSessionState(storage).live).toBeNull()
  })

  it('falls back to the selection when a version 6 live pointer is unreadable', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:36:1',
        live: { contentId: 42 },
        display: {},
      },
    })

    expect(state.live?.contentId).toBe('quran:36:1')
  })
  it('falls back to the selection when a stored live queue entry no longer exists', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        mode: 'playlist',
        queue: [quranEntry],
        activeIndex: 0,
        selectedContentId: quranEntry.contentId,
        browseContentId: 'quran:1:1',
        live: {
          contentId: 'quran:36:1',
          mode: 'playlist',
          queueEntryId: 'queue:gone',
        },
        display: {},
      },
    })

    expect(state.live).toEqual({ contentId: 'quran:36:1', mode: 'playlist' })
  })

  it('keeps a stored live queue entry that still exists', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        mode: 'playlist',
        queue: [quranEntry],
        activeIndex: 0,
        selectedContentId: quranEntry.contentId,
        live: {
          contentId: quranEntry.contentId,
          mode: 'playlist',
          queueEntryId: quranEntry.id,
        },
        display: {},
      },
    })

    expect(state.live?.queueEntryId).toBe(quranEntry.id)
  })

  it('reuses the selection snapshot when the live snapshot of the same custom content is unreadable', () => {
    const snapshot = createActiveTimerAnnouncement()
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        selectedContentId: snapshot.id,
        browseContentId: 'quran:1:1',
        activeContentSnapshot: snapshot,
        live: {
          contentId: snapshot.id,
          mode: 'source-browse',
          contentSnapshot: 'broken',
        },
        display: {},
      },
    })

    expect(state.live).toEqual({
      contentId: snapshot.id,
      mode: 'source-browse',
      contentSnapshot: snapshot,
    })
  })

  it('falls back to the selection when an unreadable live snapshot has no copy to reuse', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:36:1',
        live: {
          contentId: 'announcement:x',
          mode: 'source-browse',
          contentSnapshot: { id: 'announcement:x' },
        },
        display: {},
      },
    })

    expect(state.live).toEqual({ contentId: 'quran:36:1', mode: 'source-browse' })
  })

  it('reads a session from a newer build as its selection on air, not the default session', () => {
    const state = parsePresenterSessionState({
      version: 7,
      state: {
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:36:1',
        live: { contentId: 'quran:2:255', mode: 'source-browse' },
        display: {},
      },
    })

    expect(state.selectedContentId).toBe('quran:36:1')
    expect(state.live).toEqual({ contentId: 'quran:36:1', mode: 'source-browse' })
  })

  it('still resets for a missing or invalid version', () => {
    for (const version of [0, -1, 6.5, '6', null]) {
      expect(
        parsePresenterSessionState({
          version,
          state: { selectedContentId: 'quran:36:1' },
        }).live?.contentId,
      ).toBe('quran:1:1')
    }
  })

  it('round-trips a blanked session as blanked, with the item that comes back on unblank', () => {
    const storage = createMemoryStorage()
    const onAir = present(
      select(createPresenterSessionState(), { kind: 'source', contentId: 'quran:36:1' }),
    )

    savePresenterSessionState(storage, blank(onAir))
    const restored = restorePresenterSessionState(storage)

    expect(restored.blanked).toBe(true)
    expect(restored.live?.contentId).toBe('quran:36:1')
  })

  it('round-trips a blank with nothing on air without mixing the two states up', () => {
    const storage = createMemoryStorage()

    savePresenterSessionState(
      storage,
      blank({ ...createPresenterSessionState(), live: null }),
    )
    const restored = restorePresenterSessionState(storage)

    expect(restored).toMatchObject({ blanked: true, live: null })
  })

  it('loads a version 6 session saved before blank existed as not blanked', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:36:1',
        live: { contentId: 'quran:36:1', mode: 'source-browse' },
        display: {},
      },
    })

    expect(state.blanked).toBe(false)
    expect(state.live?.contentId).toBe('quran:36:1')
  })

  it('loads older sessions and sessions from a newer build as not blanked', () => {
    for (const version of [5, 7, 99]) {
      expect(
        parsePresenterSessionState({
          version,
          state: { selectedContentId: 'quran:36:1', blanked: true },
        }).blanked,
      ).toBe(false)
    }
  })

  it('keeps a blank when the stored live pointer is unreadable, since a refresh must not show text', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:36:1',
        live: { contentId: 42 },
        blanked: true,
        display: {},
      },
    })

    expect(state.blanked).toBe(true)
    expect(state.live?.contentId).toBe('quran:36:1')
  })

  it('keeps a blank when the stored live pointer reads but its snapshot does not', () => {
    const state = parsePresenterSessionState({
      version: 6,
      state: {
        selectedContentId: 'quran:36:1',
        browseContentId: 'quran:36:1',
        live: {
          contentId: 'announcement:gone',
          mode: 'source-browse',
          contentSnapshot: { id: 'announcement:gone' },
        },
        blanked: true,
        display: {},
      },
    })

    expect(state.blanked).toBe(true)
    expect(state.live?.contentId).toBe('quran:36:1')
  })

  it('fails closed on a corrupt blanked value in a version 6 session', () => {
    for (const blanked of [true, 'true', 'yes', 1, null, {}, [], 0, '']) {
      expect(
        parsePresenterSessionState({ version: 6, state: { blanked } }).blanked,
        `blanked: ${JSON.stringify(blanked)}`,
      ).toBe(true)
    }
  })

  it('loads as unblanked only when blanked is absent or literally false', () => {
    expect(parsePresenterSessionState({ version: 6, state: {} }).blanked).toBe(false)
    expect(
      parsePresenterSessionState({ version: 6, state: { blanked: false } }).blanked,
    ).toBe(false)
  })

  it('ignores a corrupt blanked value on any other version', () => {
    for (const version of [1, 5, 7]) {
      for (const blanked of [true, 'true', 1, null, {}]) {
        expect(parsePresenterSessionState({ version, state: { blanked } }).blanked).toBe(
          false,
        )
      }
    }
  })
})
