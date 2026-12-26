import { describe, expect, it } from 'vitest'

import {
  buildCorpus,
  hadithMatn,
  parseSetText,
  searchQuran,
  searchGrouped,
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

describe('searchGrouped', () => {
  const corpus = buildCorpus(quran, raw)
  const many = [...corpus.duas, ...corpus.sets]

  it('puts line N of the open dua first under its own header', () => {
    const [first, second] = searchGrouped(many, 'dua:ashura', '2')

    expect(first?.title).toBe('Line 2 of Ziyarat Ashura')
    expect(first?.hits.map((hit) => hit.label)).toEqual(['Line 2'])
    expect(second?.title).toBe('Other matches')
  })

  it('does not match a bare number as a substring of other line numbers', () => {
    const [, others] = searchGrouped(many, 'dua:ashura', '1')

    expect(others?.hits.every((hit) => hit.label !== 'Line 10')).toBe(true)
  })

  it('finds a phrase under one header and returns nothing for empty text', () => {
    expect(searchGrouped(many, 'dua:ashura', 'peace')[0]?.hits[0]?.label).toBe('Line 2')
    expect(searchGrouped(many, 'dua:ashura', '  ')).toEqual([])
  })
})

describe('hadithMatn', () => {
  it('drops the narrator chain and the leading number', () => {
    expect(
      hadithMatn(
        '2. A has narrated from B who has said the following. “Seeking knowledge is obligatory.”',
      ),
    ).toBe('Seeking knowledge is obligatory.”')
    expect(hadithMatn('1. Seeking knowledge is obligatory')).toBe(
      'Seeking knowledge is obligatory',
    )
  })
})

describe('parseSetText', () => {
  it('makes one slide per paragraph and keeps a translation on the next line', () => {
    const slides = parseSetText('Ya Hussain\nO Hussain\n\nKarbala\n\n\nYa Hussain')

    expect(slides.map((slide) => slide.label)).toEqual(['Slide 1', 'Slide 2', 'Slide 3'])
    expect(slides[0]?.english).toBe('Ya Hussain\nO Hussain')
  })

  it('returns no slides for empty text', () => {
    expect(parseSetText('   ')).toEqual([])
  })
})
