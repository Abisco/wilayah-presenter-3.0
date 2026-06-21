import { describe, expect, it } from 'vitest'

import { createPhaseOneQuranLibraryFromQuranData, searchPhaseOneContent } from './index'
import {
  getNextQuranBrowseContentId,
  getPreviousQuranBrowseContentId,
} from './quran-navigation'

const quranLibrary = createPhaseOneQuranLibraryFromQuranData({
  chapters: [
    chapter(1, 'Al-Fatihah', 'The Opening', 7),
    chapter(2, 'Al-Baqarah', 'The Cow', 286),
    chapter(8, 'Al-Anfal', 'The Spoils', 75),
    chapter(9, 'At-Tawbah', 'The Repentance', 129),
    chapter(17, 'Al-Isra', 'The Night Journey', 111),
    chapter(18, 'Al-Kahf', 'The Cave', 110),
    chapter(36, 'Ya-Sin', 'Ya Sin', 83),
  ],
  verses: [
    verse(1, 1, 1),
    verse(1, 7, 7),
    verse(2, 1, 8),
    verse(8, 75, 1_235),
    verse(9, 1, 1_236),
    verse(17, 80, 2_109),
    verse(17, 111, 2_140),
    verse(18, 1, 2_141),
    verse(36, 1, 3_706),
  ],
})

describe('Quran Browse navigation', () => {
  it('rolls across ordinary surah boundaries with virtual Bismillah', () => {
    expect(getNextQuranBrowseContentId('quran:17:111', quranLibrary)).toBe(
      'quran:bismillah:18',
    )
    expect(getNextQuranBrowseContentId('quran:bismillah:18', quranLibrary)).toBe(
      'quran:18:1',
    )
    expect(getPreviousQuranBrowseContentId('quran:18:1', quranLibrary)).toBe(
      'quran:bismillah:18',
    )
    expect(getPreviousQuranBrowseContentId('quran:bismillah:18', quranLibrary)).toBe(
      'quran:17:111',
    )
  })

  it('skips virtual Bismillah before Surah 9', () => {
    expect(getNextQuranBrowseContentId('quran:8:75', quranLibrary)).toBe('quran:9:1')
    expect(getPreviousQuranBrowseContentId('quran:9:1', quranLibrary)).toBe('quran:8:75')
  })

  it('shows virtual Bismillah after Surah 1', () => {
    expect(getNextQuranBrowseContentId('quran:1:7', quranLibrary)).toBe(
      'quran:bismillah:2',
    )
  })
})

describe('Quran Browse search targets', () => {
  it('resolves surah-only searches to virtual Bismillah when applicable', () => {
    expect(searchPhaseOneContent('Yasin', quranLibrary)[0]?.item).toMatchObject({
      id: 'quran:bismillah:36',
      title: 'Surah Yasin',
      source: {
        label: 'Surah Yasin (36)',
      },
    })
    expect(searchPhaseOneContent('36', quranLibrary)[0]?.item.id).toBe(
      'quran:bismillah:36',
    )
  })

  it('resolves verse-specific searches to the exact verse', () => {
    expect(searchPhaseOneContent('36:1', quranLibrary)[0]?.item).toMatchObject({
      id: 'quran:36:1',
      title: 'Yasin 36:1',
    })
  })

  it('does not handle Quran ranges in Phase 1', () => {
    expect(searchPhaseOneContent('36:1-5', quranLibrary)).toEqual([])
  })
})

function chapter(
  number: number,
  nameTransliteration: string,
  nameEnglish: string,
  totalVerses: number,
) {
  return {
    number,
    nameArabic: `سورة ${number}`,
    nameTransliteration,
    nameEnglish,
    totalVerses,
  }
}

function verse(surahNumber: number, ayahNumber: number, overallVerseNumber: number) {
  return {
    verseKey: `${surahNumber}:${ayahNumber}`,
    surahNumber,
    ayahNumber,
    overallVerseNumber,
    arabicText: `آية ${surahNumber}:${ayahNumber}`,
    qaraiText: `Translation ${surahNumber}:${ayahNumber}`,
  }
}
