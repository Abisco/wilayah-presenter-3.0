import { describe, expect, it } from 'vitest'

import {
  addQueueEntry,
  createPresenterSessionState,
  parsePresenterSessionState,
  presenterSessionStorageKey,
  restorePresenterSessionState,
  savePresenterSessionState,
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
          autoResize: false,
          arabicFontSize: 52,
          translationFontSize: 28,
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
          textFitMode: 'fixed',
          minimumAutoResizeFontSize: 18,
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
          arabicFontSize: -10,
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
    expect(state.display.arabicFontSize).toBe(46)
    expect(state.display.panelBackgroundColor).toBeNull()
    expect(state.display.panelBackgroundOpacity).toBe(100)
    expect(state.display.arabicTextColor).toBeNull()
    expect(state.display.translationTextColor).toBe('#f6e7bc')
    expect(state.display.textPlacementScope).toBe('translation')
    expect(state.display.textPlacementZone).toBe('auto')
    expect(state.display.languageLayerGap).toBe('normal')
    expect(state.display.minimumAutoResizeFontSize).toBe(12)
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
        },
      },
    })

    expect(state.display.templateFamilyId).toBe('template-family:ziyarat-ashura-karbala')
  })
})
