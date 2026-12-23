import { describe, expect, it } from 'vitest'

import quranJson from '../../../../public/data/quran-full-data.json?raw'
import {
  createPhaseOneQuranLibraryFromQuranData,
  phaseOneFallbackQuranLibrary,
} from './phase-one-content'
import {
  buildQuranSurahOptions,
  buildQuranSurahSlides,
  countLoadedQuranVerses,
  getQuranSurahOfContentId,
  quranTotalVerses,
} from './quran-library-slides'

interface QuranJsonVerse {
  arabicText: string
  ayahNumber: number
  qaraiText: string
  surahNumber: number
}

const quranData = JSON.parse(quranJson) as { verses: QuranJsonVerse[] }
const fullQuran = createPhaseOneQuranLibraryFromQuranData(quranData)

function jsonVerse(surah: number, ayah: number): QuranJsonVerse {
  const verse = quranData.verses.find(
    (candidate) => candidate.surahNumber === surah && candidate.ayahNumber === ayah,
  )

  if (!verse) {
    throw new Error(`The corpus has no ${surah}:${ayah}`)
  }

  return verse
}

function segmentText(
  item: { segments: readonly { role: string; text: string }[] },
  role: string,
) {
  return item.segments.find((segment) => segment.role === role)?.text
}

describe('the full Quran corpus', () => {
  it('holds 6236 verses, counted from the items rather than the chapters', () => {
    const verses = fullQuran.items.filter((item) => /^quran:\d+:\d+$/.test(item.id))

    expect(quranData.verses).toHaveLength(6236)
    expect(verses).toHaveLength(6236)
    expect(new Set(verses.map((verse) => verse.id)).size).toBe(6236)
  })

  it.each([
    [2, 255],
    [2, 286],
  ])(
    'keeps the Arabic and the translation of %i:%i exactly as in the JSON',
    (surah, ayah) => {
      const item = fullQuran.items.find(
        (candidate) => candidate.id === `quran:${surah}:${ayah}`,
      )
      const source = jsonVerse(surah, ayah)

      expect(item).toBeDefined()
      expect(segmentText(item!, 'primary')).toBe(source.arabicText)
      expect(segmentText(item!, 'translation')).toBe(source.qaraiText)
    },
  )

  it('shows every virtual Bismillah as the Bismillah the corpus opens with', () => {
    const bismillah = jsonVerse(1, 1)

    for (const surah of [2, 36, 114]) {
      const slide = buildQuranSurahSlides(fullQuran, surah).slides[0]

      expect(slide?.id).toBe(`quran:bismillah:${surah}`)
      expect(segmentText(slide!, 'primary')).toBe(bismillah.arabicText)
      expect(segmentText(slide!, 'translation')).toBe(bismillah.qaraiText)
    }
  })
})

describe('buildQuranSurahSlides against the full corpus', () => {
  it('lists every verse of every surah, with nothing missing', () => {
    expect(fullQuran.chapters).toHaveLength(114)

    for (const chapter of fullQuran.chapters) {
      const { expectedVerses, missingVerses, slides } = buildQuranSurahSlides(
        fullQuran,
        chapter.number,
      )
      const verseIds = slides
        .map((slide) => slide.id)
        .filter((id) => !id.startsWith('quran:bismillah:'))

      expect(missingVerses, `surah ${chapter.number}`).toBe(0)
      expect(expectedVerses).toBe(chapter.totalVerses)
      expect(verseIds, `surah ${chapter.number}`).toEqual(
        Array.from(
          { length: chapter.totalVerses },
          (_, index) => `quran:${chapter.number}:${index + 1}`,
        ),
      )
    }
  })

  it('lists the longest surah, Al-Baqarah, as its Bismillah and all 286 verses', () => {
    const longest = Math.max(...fullQuran.chapters.map((chapter) => chapter.totalVerses))
    const { slides } = buildQuranSurahSlides(fullQuran, 2)

    expect(longest).toBe(286)
    expect(slides).toHaveLength(287)
    expect(slides[0]?.id).toBe('quran:bismillah:2')
    expect(slides.at(-1)?.id).toBe('quran:2:286')
  })

  it('gives every surah a Bismillah slide except Al-Fatihah and At-Tawbah', () => {
    const withBismillah = fullQuran.chapters
      .filter(
        (chapter) =>
          buildQuranSurahSlides(fullQuran, chapter.number).slides[0]?.id ===
          `quran:bismillah:${chapter.number}`,
      )
      .map((chapter) => chapter.number)

    expect(withBismillah).toHaveLength(112)
    expect(withBismillah).not.toContain(1)
    expect(withBismillah).not.toContain(9)
  })
})

describe('buildQuranSurahSlides with a partial library', () => {
  it('counts verses the library does not hold instead of hiding the gap', () => {
    const baqarahVersesHeld = phaseOneFallbackQuranLibrary.items.filter((item) =>
      item.id.startsWith('quran:2:'),
    ).length
    const result = buildQuranSurahSlides(
      { ...phaseOneFallbackQuranLibrary, chapters: fullQuran.chapters },
      2,
    )

    expect(result.expectedVerses).toBe(286)
    expect(result.missingVerses).toBe(286 - baqarahVersesHeld)
    expect(result.missingVerses).toBeGreaterThan(0)
  })

  it('returns an empty list for a surah the library does not know', () => {
    expect(buildQuranSurahSlides(fullQuran, 115)).toEqual({
      expectedVerses: 0,
      missingVerses: 0,
      slides: [],
      surahNumber: 115,
    })
  })
})

describe('buildQuranSurahOptions', () => {
  it('labels each surah with its number, name and verse count', () => {
    expect(buildQuranSurahOptions(fullQuran)[1]).toEqual({
      label: '2. Al-Baqarah (286)',
      number: 2,
      totalVerses: 286,
    })
  })
})

describe('countLoadedQuranVerses', () => {
  it('counts every verse of the full corpus and fewer for the fallback library', () => {
    expect(countLoadedQuranVerses(fullQuran)).toBe(quranTotalVerses)
    expect(countLoadedQuranVerses(phaseOneFallbackQuranLibrary)).toBeLessThan(
      quranTotalVerses,
    )
  })
})

describe('getQuranSurahOfContentId', () => {
  it.each([
    ['quran:2:255', 2],
    ['quran:bismillah:36', 36],
    ['dua:kumayl', null],
  ])('reads the surah of %s', (id, surah) => {
    expect(getQuranSurahOfContentId(id)).toBe(surah)
  })
})
