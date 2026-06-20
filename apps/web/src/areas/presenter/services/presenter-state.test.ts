import { describe, expect, it } from 'vitest'

import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'

import {
  addQueueEntry,
  createPresenterSessionState,
  createQueueEntryFromContent,
  getActiveQueueEntry,
  goToNextQueueItem,
  goToPreviousQueueItem,
  moveQueueEntry,
  removeQueueEntry,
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

  it('adds the first item and selects it', () => {
    const entry = createQueueEntryFromContent(quranContent)
    const state = addQueueEntry(createPresenterSessionState(), entry)

    expect(state.activeIndex).toBe(0)
    expect(getActiveQueueEntry(state)).toEqual(entry)
    expect(state.selectedContentId).toBe('quran:17:80')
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
      showArabic: true,
      showTranslation: true,
    })
  })
})
