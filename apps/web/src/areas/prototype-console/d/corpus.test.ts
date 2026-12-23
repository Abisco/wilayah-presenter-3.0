import { describe, expect, it } from 'vitest'

import {
  buildCorpus,
  parseSetText,
  searchQuran,
  searchSequences,
  type QuranData,
} from './corpus'
import type { RawCorpus } from './corpus-data.generated'

const quran: QuranData = {
  chapters: [
    {
      number: 1,
      nameArabic: 'الفاتحة',
      nameTransliteration: 'Al-Fatihah',
      nameEnglish: 'The Opener',
      totalVerses: 2,
    },
    {
      number: 2,
      nameArabic: 'البقرة',
      nameTransliteration: 'Al-Baqarah',
      nameEnglish: 'The Cow',
      totalVerses: 3,
    },
  ],
  verses: [
    { surahNumber: 1, ayahNumber: 1, arabicText: 'ا', qaraiText: 'In the Name of Allah' },
    {
      surahNumber: 1,
      ayahNumber: 2,
      arabicText: 'ب',
      qaraiText: 'All praise belongs to Allah',
    },
    { surahNumber: 2, ayahNumber: 1, arabicText: 'ت', qaraiText: 'Alif Lam Mim' },
    { surahNumber: 2, ayahNumber: 2, arabicText: 'ث', qaraiText: 'This is the Book' },
    {
      surahNumber: 2,
      ayahNumber: 3,
      arabicText: 'ج',
      qaraiText: 'Who believe in the unseen',
    },
  ],
}

const raw: RawCorpus = {
  duas: [
    {
      id: 'ashura',
      title: 'Ziyarat Ashura',
      arabicTitle: 'زيارة عاشوراء',
      lines: [
        { arabic: '', english: 'Say this standing', instruction: true },
        { arabic: 'سلام', english: 'Peace be upon you' },
      ],
    },
  ],
  hadiths: [{ n: 1, arabic: 'ح', english: '1. Seeking knowledge is obligatory' }],
  sets: [
    {
      id: 'matam-response',
      title: 'Matam response',
      slides: [{ label: 'Chorus', english: 'Hussain, Hussain' }],
    },
  ],
}

describe('buildCorpus', () => {
  const corpus = buildCorpus(quran, raw)

  it('keeps every surah with its verse count and a reference label per slide', () => {
    expect(corpus.surahs).toHaveLength(2)
    expect(corpus.surahs[1]?.slides.map((slide) => slide.label)).toEqual([
      '2:1',
      '2:2',
      '2:3',
    ])
  })

  it('marks English-only instruction lines and leaves the sample set unsaved', () => {
    expect(corpus.duas[0]?.slides[0]).toMatchObject({
      arabic: '',
      instruction: true,
      label: 'Note 1',
    })
    expect(corpus.byId.get('set:matam-response')?.saved).toBe(false)
  })

  it('strips the hadith number from the one-line gist', () => {
    expect(corpus.hadith.slides[0]?.gist).toBe('Seeking knowledge is obligatory')
  })
})

describe('searchQuran', () => {
  const corpus = buildCorpus(quran, raw)

  it('jumps to a reference in several spellings', () => {
    for (const text of ['2:3', '2 3', '2.3']) {
      expect(searchQuran(corpus, text)[0]?.cursor).toEqual({
        sequenceId: 'quran:2',
        index: 2,
      })
    }
  })

  it('treats a bare number as the first verse and rejects a missing verse', () => {
    expect(searchQuran(corpus, '2')[0]?.cursor).toEqual({
      sequenceId: 'quran:2',
      index: 0,
    })
    expect(searchQuran(corpus, '2:99')).toEqual([])
  })

  it('searches the English text and surah names, scoped to the Quran', () => {
    expect(searchQuran(corpus, 'unseen').map((hit) => hit.label)).toEqual(['2:3'])
    expect(searchQuran(corpus, 'baqarah')[0]?.cursor.sequenceId).toBe('quran:2')
  })
})

describe('searchSequences', () => {
  const corpus = buildCorpus(quran, raw)

  it('finds a dua line by its number and by a phrase', () => {
    expect(searchSequences(corpus.duas, '2')[0]?.cursor).toEqual({
      sequenceId: 'dua:ashura',
      index: 1,
    })
    expect(searchSequences(corpus.duas, 'peace')[0]?.label).toBe('Line 2')
  })

  it('returns nothing for an empty query', () => {
    expect(searchSequences(corpus.duas, '  ')).toEqual([])
  })
})

describe('parseSetText', () => {
  it('pairs each line with its translation and repeats an empty chorus block', () => {
    const slides = parseSetText(
      '[Chorus]\nYa Hussain\nTranslation: O Hussain\n---\n[Verse 1]\nLine one\n---\n[Chorus]',
    )

    expect(slides.map((slide) => slide.label)).toEqual(['Chorus', 'Verse 1', 'Chorus'])
    expect(slides[0]?.english).toBe('Ya Hussain\nO Hussain')
    expect(slides[2]?.english).toBe(slides[0]?.english)
  })

  it('numbers the slides of a multi-line block and ignores transliteration', () => {
    const slides = parseSetText('[Verse]\nA\nTransliteration: a\nB')

    expect(slides.map((slide) => slide.label)).toEqual(['Verse · 1', 'Verse · 2'])
    expect(slides.map((slide) => slide.english)).toEqual(['A', 'B'])
  })

  it('returns no slides for empty text', () => {
    expect(parseSetText('   ')).toEqual([])
  })
})
