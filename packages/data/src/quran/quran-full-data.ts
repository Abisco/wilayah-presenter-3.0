import { qaraiTranslationResource } from './quran-fixtures'
import type { QuranChapter, QuranTranslationResource, QuranVerse } from './quran-types'

interface QuranFullData {
  chapters: readonly QuranFullChapterData[]
  verses: readonly QuranFullVerseData[]
}

interface QuranFullChapterData {
  number: number
  nameArabic: string
  nameTransliteration: string
  nameEnglish: string
  totalVerses: number
}

interface QuranFullVerseData {
  verseKey: string
  surahNumber: number
  ayahNumber: number
  overallVerseNumber: number
  arabicText: string
  qaraiText: string
}

export interface QuranFullDataSet {
  chapters: readonly QuranChapter[]
  translations: readonly QuranTranslationResource[]
  verses: readonly QuranVerse[]
}

export const quranFullTranslations: readonly QuranTranslationResource[] = [
  qaraiTranslationResource,
]

export function createQuranFullDataSet(input: unknown): QuranFullDataSet {
  const data = readQuranFullData(input)
  const chapters = data.chapters.map((chapter) => ({
    number: chapter.number,
    nameArabic: chapter.nameArabic,
    nameTransliteration: chapter.nameTransliteration,
    nameEnglish: chapter.nameEnglish,
    totalVerses: chapter.totalVerses,
  }))
  const chaptersByNumber = new Map(chapters.map((chapter) => [chapter.number, chapter]))
  const verses = data.verses.map((verse) => {
    const chapter = chaptersByNumber.get(verse.surahNumber)

    if (!chapter) {
      throw new Error(`Missing Quran chapter ${verse.surahNumber}`)
    }

    return {
      reference: {
        surahNumber: verse.surahNumber,
        ayahNumber: verse.ayahNumber,
        verseKey: verse.verseKey,
        overallVerseNumber: verse.overallVerseNumber,
      },
      chapter,
      arabicText: verse.arabicText,
      arabicSource: 'uthmani' as const,
      translations: [
        {
          resourceId: qaraiTranslationResource.id,
          text: verse.qaraiText,
          language: qaraiTranslationResource.language,
          direction: qaraiTranslationResource.direction,
          translator: qaraiTranslationResource.translator,
          sourceLabel: qaraiTranslationResource.sourceLabel,
        },
      ],
    }
  })

  return {
    chapters,
    translations: quranFullTranslations,
    verses,
  }
}

function readQuranFullData(input: unknown): QuranFullData {
  if (
    !isRecord(input) ||
    !Array.isArray(input.chapters) ||
    !Array.isArray(input.verses)
  ) {
    throw new Error('Invalid Quran full data payload')
  }

  return {
    chapters: input.chapters.map(readChapter),
    verses: input.verses.map(readVerse),
  }
}

function readChapter(input: unknown): QuranFullChapterData {
  if (!isRecord(input)) {
    throw new Error('Invalid Quran chapter payload')
  }

  return {
    number: readNumber(input.number, 'chapter number'),
    nameArabic: readString(input.nameArabic, 'chapter Arabic name'),
    nameTransliteration: readString(input.nameTransliteration, 'chapter transliteration'),
    nameEnglish: readString(input.nameEnglish, 'chapter English name'),
    totalVerses: readNumber(input.totalVerses, 'chapter total verses'),
  }
}

function readVerse(input: unknown): QuranFullVerseData {
  if (!isRecord(input)) {
    throw new Error('Invalid Quran verse payload')
  }

  return {
    verseKey: readString(input.verseKey, 'verse key'),
    surahNumber: readNumber(input.surahNumber, 'verse surah number'),
    ayahNumber: readNumber(input.ayahNumber, 'verse ayah number'),
    overallVerseNumber: readNumber(input.overallVerseNumber, 'verse overall number'),
    arabicText: readString(input.arabicText, 'verse Arabic text'),
    qaraiText: readString(input.qaraiText, 'verse Qarai text'),
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`Invalid Quran full data ${fieldName}`)
  }

  return value
}

function readNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    throw new Error(`Invalid Quran full data ${fieldName}`)
  }

  return value
}
