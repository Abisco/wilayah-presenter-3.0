import { describe, expect, it } from 'vitest'

import {
  activateManualCountdownTimer,
  createManualCountdownTimerSpec,
} from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  addQueueEntry,
  createPresenterSessionState,
  defaultPresenterDisplaySettings,
  parsePresenterSessionState,
  present,
  presenterSessionStorageKey,
  resolveOnAirOutputLook,
  restorePresenterSessionState,
  savePresenterSessionState,
  select,
} from './index'
import type { PresenterQueueEntry } from './index'
import { createMemoryStorage } from '../../../lib/browser-storage'

const quranEntry: PresenterQueueEntry = {
  id: 'queue:quran:17:80',
  contentId: 'quran:17:80',
  contentKind: 'quran_verse',
  title: 'Al-Isra 17:80',
  sourceLabel: "Qur'an 17:80, Ali Quli Qara'i English translation",
}

describe('presenter session persistence', () => {
  it('saves and restores queue and display settings', () => {
    const storage = createMemoryStorage()
    const state = addQueueEntry(
      createPresenterSessionState({
        display: {
          outputLook: 'full',
          templateFamilyId: 'template-family:quran-calm',
          backgroundAssetMode: 'manual',
          backgroundAssetId: 'background:uploaded:ashura-dome',
          outputBackgroundColor: '#00ff00',
          arabicMaxFontSize: 52,
          translationMaxFontSize: 28,
          panelBackgroundColor: '#223344',
          panelBackgroundOpacity: 42,
          arabicTextColor: '#ffffff',
          translationTextColor: '#f6e7bc',
          metadataTextColor: '#cccccc',
          textPlacementScope: 'both',
          textPlacementZone: 'camera-safe-lower-right',
          languageLayerGap: 'very-wide',
          showArabic: true,
          showTranslation: false,
        },
      }),
      quranEntry,
    )

    savePresenterSessionState(storage, state)

    expect(storage.getItem(presenterSessionStorageKey)).not.toBeNull()
    expect(restorePresenterSessionState(storage)).toEqual(state)
  })

  it('resets safely when persisted state is invalid', () => {
    const storage = createMemoryStorage()

    storage.setItem(presenterSessionStorageKey, '{not-json')

    expect(restorePresenterSessionState(storage)).toEqual(createPresenterSessionState())
  })

  it('restores stale language visibility settings with output text still visible', () => {
    const state = parsePresenterSessionState({
      version: 4,
      state: {
        queue: [],
        display: {
          showArabic: false,
          showTranslation: false,
        },
      },
    })

    expect(state.display.showArabic).toBe(true)
    expect(state.display.showTranslation).toBe(true)
  })

  it('drops invalid queue entries and clamps active index', () => {
    const state = parsePresenterSessionState({
      version: 1,
      state: {
        queue: [
          quranEntry,
          {
            id: 'bad',
            contentId: 'bad',
            contentKind: 'unknown',
            title: 'Bad',
          },
        ],
        activeIndex: 20,
        display: {
          outputLook: 'not-real',
          arabicMaxFontSize: -10,
          translationMaxFontSize: 400,
          outputBackgroundColor: 'green',
          panelBackgroundColor: 'not-a-color',
          panelBackgroundOpacity: 300,
          arabicTextColor: '#bad',
          translationTextColor: '#f6e7bc',
          textPlacementScope: 'not-real',
          textPlacementZone: 'not-real',
          languageLayerGap: 'not-real',
        },
      },
    })

    expect(state.queue).toEqual([quranEntry])
    expect(state.activeIndex).toBe(0)
    expect(state.display.outputLook).toBe('lower-third')
    expect(state.display.templateFamilyId).toBeNull()
    expect(state.display.backgroundAssetMode).toBe('automatic')
    expect(state.display.backgroundAssetId).toBeNull()
    expect(state.display.outputBackgroundColor).toBe('#000000')
    expect(state.display.arabicMaxFontSize).toBe(46)
    expect(state.display.translationMaxFontSize).toBe(120)
    expect(state.display.panelBackgroundColor).toBeNull()
    expect(state.display.panelBackgroundOpacity).toBe(100)
    expect(state.display.arabicTextColor).toBeNull()
    expect(state.display.translationTextColor).toBe('#f6e7bc')
    expect(state.display.textPlacementScope).toBe('translation')
    expect(state.display.textPlacementZone).toBe('auto')
    expect(state.display.languageLayerGap).toBe('normal')
  })

  it('migrates the legacy readable text placement setting', () => {
    const state = parsePresenterSessionState({
      version: 3,
      state: {
        queue: [],
        display: {
          readableTextPlacement: 'camera-safe-lower-left',
        },
      },
    })

    expect(state.display.textPlacementScope).toBe('translation')
    expect(state.display.textPlacementZone).toBe('camera-safe-lower-left')
  })

  it('migrates old Quran Browse persisted state into source Browse state', () => {
    const state = parsePresenterSessionState({
      version: 2,
      state: {
        mode: 'quran-browse',
        selectedContentId: 'quran:36:1',
        quranBrowseContentId: 'quran:36:1',
        queue: [],
        display: {},
      },
    })

    expect(state).toMatchObject({
      mode: 'source-browse',
      selectedContentId: 'quran:36:1',
      browseContentId: 'quran:36:1',
    })
  })

  it('restores the selected template family when present', () => {
    const state = parsePresenterSessionState({
      version: 3,
      state: {
        queue: [],
        display: {
          templateFamilyId: 'template-family:ziyarat-ashura-karbala',
          backgroundAssetId: 'background:uploaded:ashura-dome',
          outputBackgroundColor: '#ffffff',
        },
      },
    })

    expect(state.display.templateFamilyId).toBe('template-family:ziyarat-ashura-karbala')
    expect(state.display.backgroundAssetMode).toBe('manual')
    expect(state.display.backgroundAssetId).toBe('background:uploaded:ashura-dome')
    expect(state.display.outputBackgroundColor).toBe('#ffffff')
  })

  it('restores an explicit style background without keeping stale asset ids', () => {
    const state = parsePresenterSessionState({
      version: 4,
      state: {
        queue: [],
        display: {
          backgroundAssetMode: 'style',
          backgroundAssetId: 'background:uploaded:ashura-dome',
        },
      },
    })

    expect(state.display.backgroundAssetMode).toBe('style')
    expect(state.display.backgroundAssetId).toBeNull()
  })

  it('saves a chosen style background as an explicit choice, not the black default', () => {
    const storage = createMemoryStorage()
    const state = createPresenterSessionState({
      display: { ...defaultPresenterDisplaySettings, outputBackgroundColor: null },
    })

    savePresenterSessionState(storage, state)

    expect(restorePresenterSessionState(storage).display.outputBackgroundColor).toBeNull()
  })

  it('reads an untouched pre-v5 session as the new black default', () => {
    const state = parsePresenterSessionState({
      version: 4,
      state: {
        queue: [],
        display: {
          outputLook: 'lower-third',
          backgroundAssetMode: 'automatic',
          backgroundAssetId: null,
          outputBackgroundColor: null,
        },
      },
    })

    expect(state.display.outputBackgroundColor).toBe('#000000')
  })

  it('keeps pre-v5 explicit background choices instead of forcing black', () => {
    const manualAsset = parsePresenterSessionState({
      version: 4,
      state: {
        queue: [],
        display: {
          backgroundAssetMode: 'manual',
          backgroundAssetId: 'background:uploaded:ashura-dome',
          outputBackgroundColor: null,
        },
      },
    })
    const style = parsePresenterSessionState({
      version: 4,
      state: {
        queue: [],
        display: { backgroundAssetMode: 'style', outputBackgroundColor: null },
      },
    })
    const color = parsePresenterSessionState({
      version: 4,
      state: { queue: [], display: { outputBackgroundColor: '#00ff00' } },
    })

    expect(manualAsset.display.outputBackgroundColor).toBeNull()
    expect(style.display.outputBackgroundColor).toBeNull()
    expect(color.display.outputBackgroundColor).toBe('#00ff00')
  })

  it('falls back to black for an invalid saved colour in a v5 session', () => {
    const state = parsePresenterSessionState({
      version: 5,
      state: { queue: [], display: { outputBackgroundColor: 'green' } },
    })

    expect(state.display.outputBackgroundColor).toBe('#000000')
  })

  it('saves and restores the output follow room invite card', () => {
    const storage = createMemoryStorage()
    const state = createPresenterSessionState({
      followRoomInvite: {
        displayMode: 'full_slide',
        expiresAt: '2026-06-27T22:00:00.000Z',
        joinCode: 'AB7KM9',
        joinUrl: 'https://wilayahpresenter.com/follow?code=AB7KM9',
      },
    })

    savePresenterSessionState(storage, state)

    expect(restorePresenterSessionState(storage).followRoomInvite).toEqual({
      displayMode: 'full_slide',
      expiresAt: '2026-06-27T22:00:00.000Z',
      joinCode: 'AB7KM9',
      joinUrl: 'https://wilayahpresenter.com/follow?code=AB7KM9',
    })
  })

  it('defaults restored follow room invite cards to overlay mode', () => {
    const state = parsePresenterSessionState({
      version: 4,
      state: {
        display: {},
        followRoomInvite: {
          expiresAt: '2026-06-27T22:00:00.000Z',
          joinCode: 'AB7KM9',
          joinUrl: 'https://wilayahpresenter.com/follow?code=AB7KM9',
        },
      },
    })

    expect(state.followRoomInvite?.displayMode).toBe('overlay')
  })

  it('saves and restores the active timer content snapshot', () => {
    const storage = createMemoryStorage()
    const activeContentSnapshot = createActiveTimerAnnouncement()
    const state = createPresenterSessionState({
      selectedContentId: activeContentSnapshot.id,
      activeContentSnapshot,
    })

    savePresenterSessionState(storage, state)

    expect(JSON.parse(storage.getItem(presenterSessionStorageKey) ?? '{}')).toMatchObject(
      {
        version: 6,
        state: {
          activeContentSnapshot: {
            id: 'announcement:maghrib-timer',
            announcementTimer: {
              startedAt: '2026-06-26T18:00:00.000Z',
              endsAt: '2026-06-26T18:31:00.000Z',
            },
          },
        },
      },
    )
    expect(restorePresenterSessionState(storage).activeContentSnapshot).toMatchObject({
      id: 'announcement:maghrib-timer',
      announcementTimer: {
        startedAt: '2026-06-26T18:00:00.000Z',
        endsAt: '2026-06-26T18:31:00.000Z',
      },
    })
  })

  it('carries saved slider-era font sizes over as the maximum sizes and drops the sliders', () => {
    const state = parsePresenterSessionState({
      version: 4,
      state: {
        queue: [],
        display: {
          arabicFontSize: 58,
          translationFontSize: 36,
          textFitMode: 'fixed',
          autoResize: false,
          textFillPercent: 100,
          sourceTextSharePercent: 70,
          minimumAutoResizeFontSize: 20,
        },
      },
    })

    expect(state.display).toEqual({
      ...defaultPresenterDisplaySettings,
      arabicMaxFontSize: 58,
      translationMaxFontSize: 36,
    })
  })
})

function createActiveTimerAnnouncement(): ContentItem {
  return {
    id: 'announcement:maghrib-timer',
    kind: 'announcement',
    title: 'Maghrib timer',
    segments: [],
    source: {
      sourceKind: 'manual',
      label: 'Manual local entry',
    },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-26T17:59:00.000Z',
    updatedAt: '2026-06-26T17:59:00.000Z',
    announcementTimer: activateManualCountdownTimer(
      createManualCountdownTimerSpec({
        label: 'Maghrib in:',
        durationSeconds: 31 * 60,
        language: 'en',
      }),
      {
        startedAt: '2026-06-26T18:00:00.000Z',
        endsAt: '2026-06-26T18:31:00.000Z',
      },
    ),
  }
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
})
