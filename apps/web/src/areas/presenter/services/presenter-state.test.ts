import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'

import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getActivePlaylistEntry,
  getActiveQueueEntry,
  goToNextPresenterItem,
  goToNextQueueItem,
  goToPreviousPresenterItem,
  goToPreviousQueueItem,
  moveQueueEntry,
  presentQuranBrowseContent,
  removeQueueEntry,
  selectQueueIndex,
  setPresenterMode,
  updatePresenterDisplaySettings,
} from './index'

const quranContent = quranVerseToContentItem(quranFixtureVerses[1]!, {
  now: '2026-06-20T00:00:00.000Z',
})

describe('presenter session state', () => {
  it('creates mixed-content-ready queue entries from content items', () => {
    const entry = createQueueEntryFromContent(quranContent)

    expect(entry).toMatchObject({
      id: 'queue:quran:17:80',
      contentId: 'quran:17:80',
      contentKind: 'quran_verse',
      title: 'Al-Isra 17:80',
      sourceLabel: "Qur'an 17:80, Ali Quli Qara'i English translation",
    })
  })

  it('starts in Quran Browse Mode with Al-Fatihah live', () => {
    expect(createPresenterSessionState()).toMatchObject({
      mode: 'quran-browse',
      selectedContentId: 'quran:1:1',
      quranBrowseContentId: 'quran:1:1',
      activeIndex: -1,
    })
  })

  it('adds the first item without changing the live Quran Browse item', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const state = addQueueEntry(createPresenterSessionState(), entry)

    expect(state.activeIndex).toBe(0)
    expect(getActiveQueueEntry(state)).toEqual(entry)
    expect(getActivePlaylistEntry(state)).toBeNull()
    expect(state.mode).toBe('quran-browse')
    expect(state.selectedContentId).toBe('quran:1:1')
  })

  it('moves through queue items without leaving valid bounds', () => {
    const first = createQueueEntryFromContent(quranContent, { id: 'queue:first' })
    const second = {
      id: 'queue:announcement',
      contentId: 'announcement:parking',
      contentKind: 'announcement' as const,
      title: 'Parking update',
    }
    const state = addQueueEntry(
      addQueueEntry(createPresenterSessionState(), first),
      second,
    )

    const nextState = goToNextQueueItem(state)
    const beyondEndState = goToNextQueueItem(nextState)
    const previousState = goToPreviousQueueItem(beyondEndState)

    expect(getActiveQueueEntry(nextState)?.id).toBe('queue:announcement')
    expect(getActiveQueueEntry(beyondEndState)?.id).toBe('queue:announcement')
    expect(getActiveQueueEntry(previousState)?.id).toBe('queue:first')
  })

  it('enters Playlist Mode only when a queue row is selected', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const state = selectQueueIndex(addQueueEntry(createPresenterSessionState(), entry), 0)

    expect(state.mode).toBe('playlist')
    expect(state.selectedContentId).toBe('quran:17:80')
    expect(getActivePlaylistEntry(state)).toEqual(entry)
  })

  it('switches between Quran Browse Mode and Playlist Mode explicitly', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const queuedState = addQueueEntry(
      presentQuranBrowseContent(createPresenterSessionState(), 'quran:36:1'),
      entry,
    )
    const playlistState = setPresenterMode(queuedState, 'playlist')
    const quranBrowseState = setPresenterMode(playlistState, 'quran-browse')

    expect(playlistState).toMatchObject({
      mode: 'playlist',
      activeIndex: 0,
      selectedContentId: 'quran:17:80',
      quranBrowseContentId: 'quran:36:1',
    })
    expect(quranBrowseState).toMatchObject({
      mode: 'quran-browse',
      selectedContentId: 'quran:36:1',
      quranBrowseContentId: 'quran:36:1',
    })
  })

  it('presents Quran content immediately and exits Playlist Mode', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const playlistState = selectQueueIndex(
      addQueueEntry(createPresenterSessionState(), entry),
      0,
    )
    const state = presentQuranBrowseContent(playlistState, 'quran:36:1')

    expect(state.mode).toBe('quran-browse')
    expect(state.selectedContentId).toBe('quran:36:1')
    expect(state.quranBrowseContentId).toBe('quran:36:1')
    expect(state.activeIndex).toBe(0)
  })

  it('navigates by Quran Browse Mode or Playlist Mode explicitly', () => {
    const first = createQueueEntryFromContent(quranContent, { id: 'queue:first' })
    const second = {
      id: 'queue:announcement',
      contentId: 'announcement:parking',
      contentKind: 'announcement' as const,
      title: 'Parking update',
    }
    const queueState = addQueueEntry(
      addQueueEntry(createPresenterSessionState(), first),
      second,
    )
    const navigation = {
      getNextContentId: () => 'quran:1:2',
      getPreviousContentId: () => 'quran:1:1',
    }

    expect(goToNextPresenterItem(queueState, navigation)).toMatchObject({
      mode: 'quran-browse',
      selectedContentId: 'quran:1:2',
    })

    const playlistState = selectQueueIndex(queueState, 0)

    expect(goToNextPresenterItem(playlistState, navigation)).toMatchObject({
      mode: 'playlist',
      activeIndex: 1,
      selectedContentId: 'announcement:parking',
    })
    expect(goToPreviousPresenterItem(playlistState, navigation)).toMatchObject({
      mode: 'playlist',
      activeIndex: 0,
      selectedContentId: 'quran:17:80',
    })
  })

  it('reorders and removes queue entries while keeping selection sane', () => {
    const first = createQueueEntryFromContent(quranContent, { id: 'queue:first' })
    const second = {
      id: 'queue:announcement',
      contentId: 'announcement:parking',
      contentKind: 'announcement' as const,
      title: 'Parking update',
    }
    const state = addQueueEntry(
      addQueueEntry(createPresenterSessionState(), first),
      second,
    )

    const movedState = moveQueueEntry(state, 'queue:announcement', 0)
    const removedState = removeQueueEntry(movedState, 'queue:first')

    expect(movedState.queue.map((entry) => entry.id)).toEqual([
      'queue:announcement',
      'queue:first',
    ])
    expect(getActiveQueueEntry(removedState)?.id).toBe('queue:announcement')
  })

  it('updates display settings without dropping defaults', () => {
    const state = updatePresenterDisplaySettings(createPresenterSessionState(), {
      outputLook: 'full',
      autoResize: false,
    })

    expect(state.display).toMatchObject({
      outputLook: 'full',
      autoResize: false,
      minimumAutoResizeFontSize: 12,
      showArabic: true,
      showTranslation: true,
    })
  })
})
