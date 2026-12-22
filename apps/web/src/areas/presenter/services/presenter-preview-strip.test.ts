import { describe, expect, it } from 'vitest'

import { createZiyaratAshuraFixtures } from '@wilayah/data'

import { corpusItemToPresenterContentItem } from './corpus-presenter-adapter'
import { createPhaseOneQuranLibraryFromQuranData } from './phase-one-content'
import { present, removeEntryKeepingLive, select } from './presenter-live'
import {
  buildFollowRoomPreviewStrip,
  buildPresenterPreviewStrip,
} from './presenter-preview-strip'
import {
  createPresenterSessionState,
  createQueueEntryFromContent,
} from './presenter-state'

const quranLibrary = createPhaseOneQuranLibraryFromQuranData({
  chapters: [
    chapter(1, 'Al-Fatihah', 'The Opening', 7),
    chapter(2, 'Al-Baqarah', 'The Cow', 286),
    chapter(3, 'Ali Imran', 'Family of Imran', 200),
  ],
  verses: [
    verse(1, 1, 1),
    verse(1, 7, 7),
    verse(2, 1, 8),
    verse(2, 2, 9),
    verse(2, 3, 10),
    verse(3, 1, 294),
  ],
})
const ziyaratItems = createZiyaratAshuraFixtures().map((item) =>
  corpusItemToPresenterContentItem(item),
)
const library = {
  items: [...quranLibrary.items, ...ziyaratItems],
  quran: quranLibrary,
}

describe('presenter preview strip', () => {
  it('builds a finite playlist window around the active queue item', () => {
    const queueItems = quranLibrary.items.slice(0, 6)
    const activeQueueItem = queueItems[2]

    if (!activeQueueItem) {
      throw new Error('Expected test Quran fixture to include an active queue item')
    }

    const state = createPresenterSessionState({
      activeIndex: 2,
      mode: 'playlist',
      queue: queueItems.map((item, index) =>
        createQueueEntryFromContent(item, { id: `queue:${index}` }),
      ),
      selectedContentId: activeQueueItem.id,
    })

    const strip = buildPresenterPreviewStrip({
      afterCount: 1,
      beforeCount: 1,
      contentLibrary: library,
      state,
    })

    expect(strip.hasEarlier).toBe(true)
    expect(strip.hasLater).toBe(true)
    expect(strip.items.map((item) => item.title)).toEqual([
      queueItems[1]?.title,
      queueItems[2]?.title,
      queueItems[3]?.title,
    ])
    expect(strip.items.map((item) => item.previewText.originalText)).toEqual([
      'آية 1:7',
      'آية 2:1',
      'آية 2:2',
    ])
    expect(strip.items.map((item) => item.previewText.translationText)).toEqual([
      'Translation 1:7',
      'Translation 2:1',
      'Translation 2:2',
    ])
    expect(strip.items.map((item) => item.current)).toEqual([false, true, false])
    expect(strip.items[1]).toMatchObject({
      content: queueItems[2],
      queueIndex: 2,
      type: 'playlist',
    })
  })

  it('builds a source-browse window around the selected Quran item', () => {
    const state = createPresenterSessionState({
      browseContentId: 'quran:2:1',
      mode: 'source-browse',
      selectedContentId: 'quran:2:1',
    })

    const strip = buildPresenterPreviewStrip({
      afterCount: 1,
      beforeCount: 1,
      contentLibrary: library,
      state,
    })

    expect(strip.items.map((item) => item.contentId)).toEqual([
      'quran:bismillah:2',
      'quran:2:1',
      'quran:2:2',
    ])
    expect(strip.items.map((item) => item.sourceLabel)).toEqual([
      'Quran 2:Bismillah',
      'Quran 2:1',
      'Quran 2:2',
    ])
    expect(strip.items.map((item) => item.previewText.originalText)).toEqual([
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      'آية 2:1',
      'آية 2:2',
    ])
    expect(strip.items.map((item) => item.previewText.translationText)).toEqual([
      'In the Name of Allah, the All-beneficent, the All-merciful.',
      'Translation 2:1',
      'Translation 2:2',
    ])
    expect(strip.items.map((item) => item.current)).toEqual([false, true, false])
  })

  it('keeps non-Quran source-browse windows inside the current sequence', () => {
    const state = createPresenterSessionState({
      browseContentId: 'ziyarat:ashura:passage:001',
      mode: 'source-browse',
      selectedContentId: 'ziyarat:ashura:passage:001',
    })

    const strip = buildPresenterPreviewStrip({
      afterCount: 2,
      beforeCount: 1,
      contentLibrary: library,
      state,
    })

    expect(strip.hasEarlier).toBe(false)
    expect(strip.hasLater).toBe(true)
    expect(strip.items.map((item) => item.contentId)).toEqual([
      'ziyarat:ashura:passage:001',
      'ziyarat:ashura:passage:002',
      'ziyarat:ashura:passage:003',
    ])
  })
})

describe('follow room preview strip', () => {
  const stripInput = { afterCount: 1, beforeCount: 1, contentLibrary: library }

  it('keeps the current item on what is on air while the selection moves elsewhere', () => {
    const onAir = present(
      createPresenterSessionState({
        browseContentId: 'quran:2:1',
        mode: 'source-browse',
        selectedContentId: 'quran:2:1',
      }),
    )
    const browsing = select(onAir, { kind: 'source', contentId: 'quran:3:1' })

    const consoleStrip = buildPresenterPreviewStrip({ ...stripInput, state: browsing })
    const followRoomStrip = buildFollowRoomPreviewStrip({
      ...stripInput,
      state: browsing,
    })

    expect(consoleStrip.items.find((item) => item.current)?.contentId).toBe('quran:3:1')
    expect(followRoomStrip.items.find((item) => item.current)?.contentId).toBe(
      'quran:2:1',
    )
  })

  it('keeps the strip on the detached item after the on-air row is removed', () => {
    const items = quranLibrary.items.slice(0, 3)
    const queue = items.map((item, index) =>
      createQueueEntryFromContent(item, { id: `queue:${index}` }),
    )
    const onAir = present(
      select(
        createPresenterSessionState({
          activeIndex: 1,
          mode: 'playlist',
          queue,
          selectedContentId: items[1]!.id,
        }),
        { kind: 'queue', index: 1 },
      ),
    )
    const after = removeEntryKeepingLive(onAir, 'queue:1')
    const strip = buildFollowRoomPreviewStrip({ ...stripInput, state: after })

    expect(after.selectedContentId).not.toBe(items[1]!.id)
    expect(strip.items.find((item) => item.current)?.contentId).toBe(items[1]!.id)
  })

  it('keeps the playlist strip on the on-air entry while another row is selected', () => {
    const queueItems = quranLibrary.items.slice(0, 4)
    const queue = queueItems.map((item, index) =>
      createQueueEntryFromContent(item, { id: `queue:${index}` }),
    )
    const onAir = present(
      createPresenterSessionState({
        activeIndex: 1,
        mode: 'playlist',
        queue,
        selectedContentId: queueItems[1]?.id ?? '',
      }),
    )
    const browsing = select(onAir, { kind: 'queue', index: 3 })

    const followRoomStrip = buildFollowRoomPreviewStrip({
      ...stripInput,
      state: browsing,
    })

    expect(followRoomStrip.items.find((item) => item.current)).toMatchObject({
      queueIndex: 1,
      type: 'playlist',
    })
  })
})

function chapter(
  number: number,
  nameTransliteration: string,
  nameEnglish: string,
  totalVerses: number,
) {
  return {
    nameArabic: `سورة ${number}`,
    nameEnglish,
    nameTransliteration,
    number,
    totalVerses,
  }
}

function verse(surahNumber: number, ayahNumber: number, overallVerseNumber: number) {
  return {
    arabicText: `آية ${surahNumber}:${ayahNumber}`,
    ayahNumber,
    overallVerseNumber,
    qaraiText: `Translation ${surahNumber}:${ayahNumber}`,
    surahNumber,
    verseKey: `${surahNumber}:${ayahNumber}`,
  }
}
