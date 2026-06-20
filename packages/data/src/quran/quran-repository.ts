import {
  quranFixtureChapters,
  quranFixtureTranslations,
  quranFixtureVerses,
} from './quran-fixtures'
import {
  createVerseKey,
  getQuranMatchedFields,
  normalizeQuranSearchTerm,
  parseQuranVerseReference,
} from './quran-search'
import type {
  QuranChapter,
  QuranRepository,
  QuranSearchResult,
  QuranTranslationResource,
  QuranVerse,
  QuranVerseReference,
} from './quran-types'

export interface CreateInMemoryQuranRepositoryInput {
  chapters?: readonly QuranChapter[]
  translations?: readonly QuranTranslationResource[]
  verses?: readonly QuranVerse[]
}

export function createInMemoryQuranRepository(
  input: CreateInMemoryQuranRepositoryInput = {},
): QuranRepository {
  const chapters = input.chapters ?? quranFixtureChapters
  const translations = input.translations ?? quranFixtureTranslations
  const verses = input.verses ?? quranFixtureVerses
  const versesByKey = new Map(verses.map((verse) => [verse.reference.verseKey, verse]))

  return {
    getVerse(reference) {
      return Promise.resolve(versesByKey.get(getReferenceKey(reference)) ?? null)
    },

    searchVerses(query) {
      const normalizedTerm = normalizeQuranSearchTerm(query.term)

      if (!normalizedTerm) {
        return Promise.resolve([])
      }

      const results = verses
        .map((verse) => ({
          verse: filterTranslations(verse, query.translationResourceIds),
          matchedFields: getQuranMatchedFields(verse, normalizedTerm),
        }))
        .filter((result): result is QuranSearchResult => result.matchedFields.length > 0)
        .slice(0, query.limit ?? 20)

      return Promise.resolve(results)
    },

    listChapters() {
      return Promise.resolve(chapters)
    },

    listTranslations() {
      return Promise.resolve(translations)
    },
  }
}

function getReferenceKey(reference: string | QuranVerseReference): string {
  if (typeof reference !== 'string') {
    return (
      reference.verseKey || createVerseKey(reference.surahNumber, reference.ayahNumber)
    )
  }

  return parseQuranVerseReference(reference)?.verseKey ?? reference
}

function filterTranslations(
  verse: QuranVerse,
  translationResourceIds: readonly string[] | undefined,
): QuranVerse {
  if (!translationResourceIds?.length) {
    return verse
  }

  return {
    ...verse,
    translations: verse.translations.filter((translation) =>
      translationResourceIds.includes(translation.resourceId),
    ),
  }
}
