import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  defaultPresenterDisplaySettings,
  getActivePlaylistEntry,
  getActiveQueueEntry,
  goToNextPresenterItem,
  goToNextQueueItem,
  goToPreviousPresenterItem,
  goToPreviousQueueItem,
  moveQueueEntry,
  removeQueueEntry,
  selectQueueIndex,
  selectSourceBrowseContent,
  selectTemporaryContent,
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

  it('stores manual content snapshots in queue entries for later presentation', () => {
    const announcement: ContentItem = {
      id: 'announcement:parking',
      kind: 'announcement',
      title: 'Parking notice',
      segments: [
        createTextSegment({
          id: 'announcement:parking:primary',
          role: 'primary',
          text: 'Mercedes CWWX 995 towing now',
          language: 'en',
        }),
      ],
      source: {
        sourceKind: 'manual',
        label: 'Manual local entry',
      },
      tags: [],
      moderationState: 'private',
      createdAt: '2026-06-26T18:00:00.000Z',
      updatedAt: '2026-06-26T18:00:00.000Z',
    }
    const entry = createQueueEntryFromContent(announcement)

    expect(entry.contentSnapshot).toMatchObject({
      id: 'announcement:parking',
      kind: 'announcement',
      title: 'Parking notice',
    })
  })

  it('starts in Browse Mode with Al-Fatihah live', () => {
    expect(createPresenterSessionState()).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'quran:1:1',
      browseContentId: 'quran:1:1',
      activeIndex: -1,
    })
  })

  it('adds the first item without changing the live Browse item', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const state = addQueueEntry(createPresenterSessionState(), entry)

    expect(state.activeIndex).toBe(0)
    expect(getActiveQueueEntry(state)).toEqual(entry)
    expect(getActivePlaylistEntry(state)).toBeNull()
    expect(state.mode).toBe('source-browse')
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

  it('keeps a queued output look override out of the operator layout when a row is selected', () => {
    const entry = createQueueEntryFromContent(quranContent, {
      outputLookOverride: 'alert-banner',
    })
    const state = selectQueueIndex(addQueueEntry(createPresenterSessionState(), entry), 0)

    expect(getActivePlaylistEntry(state)?.outputLookOverride).toBe('alert-banner')
    expect(state.display.outputLook).toBe(defaultPresenterDisplaySettings.outputLook)
  })

  it('keeps the queue item as the Browse anchor when the Library is picked from next', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const queuedState = addQueueEntry(
      selectSourceBrowseContent(createPresenterSessionState(), 'quran:36:1'),
      entry,
    )
    const playlistState = selectQueueIndex(queuedState, 0)
    const browseState = selectSourceBrowseContent(
      playlistState,
      playlistState.selectedContentId,
    )

    expect(playlistState).toMatchObject({
      mode: 'playlist',
      activeIndex: 0,
      selectedContentId: 'quran:17:80',
      browseContentId: 'quran:36:1',
    })
    expect(browseState).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'quran:17:80',
      browseContentId: 'quran:17:80',
    })
  })

  it('uses the queue item as the sequential navigation anchor once it is picked from the Library', () => {
    const lineTwo = {
      id: 'queue:ziyarat-ashura-line-2',
      contentId: 'ziyarat:ashura:passage:002',
      contentKind: 'ziyarat' as const,
      title: 'Ziyarat Ashura line 2',
    }
    const lineThree = {
      id: 'queue:ziyarat-ashura-line-3',
      contentId: 'ziyarat:ashura:passage:003',
      contentKind: 'ziyarat' as const,
      title: 'Ziyarat Ashura line 3',
    }
    const playlistState = selectQueueIndex(
      addQueueEntry(addQueueEntry(createPresenterSessionState(), lineTwo), lineThree),
      1,
    )
    const browseState = selectSourceBrowseContent(
      playlistState,
      playlistState.selectedContentId,
    )

    const previousState = goToPreviousPresenterItem(browseState, {
      getNextContentId: () => 'ziyarat:ashura:passage:004',
      getPreviousContentId: (contentId) =>
        contentId === 'ziyarat:ashura:passage:003'
          ? 'ziyarat:ashura:passage:002'
          : 'wrong-anchor',
    })

    expect(browseState).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'ziyarat:ashura:passage:003',
      browseContentId: 'ziyarat:ashura:passage:003',
      activeIndex: 1,
    })
    expect(previousState).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'ziyarat:ashura:passage:002',
      browseContentId: 'ziyarat:ashura:passage:002',
    })
  })

  it('presents Quran content immediately and exits Playlist Mode', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const playlistState = selectQueueIndex(
      addQueueEntry(createPresenterSessionState(), entry),
      0,
    )
    const state = selectSourceBrowseContent(playlistState, 'quran:36:1')

    expect(state.mode).toBe('source-browse')
    expect(state.selectedContentId).toBe('quran:36:1')
    expect(state.browseContentId).toBe('quran:36:1')
    expect(state.activeIndex).toBe(0)
  })

  it('presents temporary content without replacing the Browse anchor', () => {
    const browseState = selectSourceBrowseContent(
      createPresenterSessionState(),
      'quran:36:1',
    )
    const temporaryState = selectTemporaryContent(browseState, 'announcement:parking')
    const returnedState = selectSourceBrowseContent(
      temporaryState,
      temporaryState.browseContentId,
    )

    expect(temporaryState).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'announcement:parking',
      browseContentId: 'quran:36:1',
    })
    expect(returnedState).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'quran:36:1',
      browseContentId: 'quran:36:1',
    })
  })

  it('advances temporary content from the saved Browse anchor', () => {
    const temporaryState = selectTemporaryContent(
      selectSourceBrowseContent(createPresenterSessionState(), 'quran:36:1'),
      'announcement:parking',
    )
    const state = goToNextPresenterItem(temporaryState, {
      getNextContentId: (contentId) =>
        contentId === 'quran:36:1' ? 'quran:36:2' : 'wrong-anchor',
      getPreviousContentId: () => 'quran:35:45',
    })

    expect(state).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'quran:36:2',
      browseContentId: 'quran:36:2',
    })
  })

  it('navigates by Browse Mode or Playlist Mode explicitly', () => {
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
      mode: 'source-browse',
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

  it('defaults the output to a plain black background with no pattern', () => {
    expect(defaultPresenterDisplaySettings.outputBackgroundColor).toBe('#000000')
    expect(createPresenterSessionState().display.outputBackgroundColor).toBe('#000000')
  })

  it('updates display settings without dropping defaults', () => {
    const state = updatePresenterDisplaySettings(createPresenterSessionState(), {
      outputLook: 'full',
      backgroundAssetId: 'background:uploaded:ashura-dome',
      outputBackgroundColor: '#00ff00',
      arabicMaxFontSize: 60,
      panelBackgroundColor: '#223344',
      panelBackgroundOpacity: 42,
      arabicTextColor: '#ffffff',
      translationTextColor: '#f6e7bc',
      metadataTextColor: '#cccccc',
      textPlacementScope: 'both',
      textPlacementZone: 'camera-safe-lower-right',
      languageLayerGap: 'very-wide',
    })

    expect(state.display).toMatchObject({
      outputLook: 'full',
      backgroundAssetMode: 'manual',
      backgroundAssetId: 'background:uploaded:ashura-dome',
      outputBackgroundColor: '#00ff00',
      arabicMaxFontSize: 60,
      translationMaxFontSize: 30,
      panelBackgroundColor: '#223344',
      panelBackgroundOpacity: 42,
      arabicTextColor: '#ffffff',
      translationTextColor: '#f6e7bc',
      metadataTextColor: '#cccccc',
      textPlacementScope: 'both',
      textPlacementZone: 'camera-safe-lower-right',
      languageLayerGap: 'very-wide',
      showArabic: true,
      showTranslation: true,
    })
  })

  it('keeps at least one output language visible in new and updated state', () => {
    const createdState = createPresenterSessionState({
      display: {
        ...defaultPresenterDisplaySettings,
        showArabic: false,
        showTranslation: false,
      },
    })
    const updatedState = updatePresenterDisplaySettings(createPresenterSessionState(), {
      showArabic: false,
      showTranslation: false,
    })

    expect(createdState.display.showArabic).toBe(true)
    expect(createdState.display.showTranslation).toBe(true)
    expect(updatedState.display.showArabic).toBe(true)
    expect(updatedState.display.showTranslation).toBe(true)
  })

  it('normalizes background asset mode from display updates', () => {
    const defaultState = createPresenterSessionState()
    const styleState = updatePresenterDisplaySettings(defaultState, {
      backgroundAssetMode: 'style',
      backgroundAssetId: 'background:uploaded:ashura-dome',
    })
    const emptyManualState = updatePresenterDisplaySettings(defaultState, {
      backgroundAssetMode: 'manual',
    })
    const manualState = updatePresenterDisplaySettings(defaultState, {
      backgroundAssetId: 'background:uploaded:ashura-dome',
    })

    expect(defaultState.display.backgroundAssetMode).toBe('automatic')
    expect(styleState.display.backgroundAssetMode).toBe('style')
    expect(styleState.display.backgroundAssetId).toBeNull()
    expect(emptyManualState.display.backgroundAssetMode).toBe('automatic')
    expect(manualState.display.backgroundAssetMode).toBe('manual')
  })
})
