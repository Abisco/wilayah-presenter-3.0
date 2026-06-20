import type { TextDirection } from '@wilayah/domain'

export interface QuranVerseReference {
  surahNumber: number
  ayahNumber: number
  verseKey: string
  overallVerseNumber?: number
}

export interface QuranChapter {
  number: number
  nameArabic: string
  nameTransliteration: string
  nameEnglish: string
  totalVerses: number
}

export interface QuranTranslationResource {
  id: string
  name: string
  language: string
  languageName: string
  direction: TextDirection
  translator: string
  sourceLabel: string
  usage: 'non-commercial'
}

export interface QuranVerseTranslation {
  resourceId: string
  text: string
  language: string
  direction: TextDirection
  translator: string
  sourceLabel: string
}

export interface QuranVerse {
  reference: QuranVerseReference
  chapter: QuranChapter
  arabicText: string
  arabicSource: 'uthmani'
  translations: readonly QuranVerseTranslation[]
}

export interface QuranSearchQuery {
  term: string
  translationResourceIds?: readonly string[]
  limit?: number
}

export interface QuranSearchResult {
  verse: QuranVerse
  matchedFields: readonly ('reference' | 'chapter' | 'arabic' | 'translation')[]
}

export interface QuranRepository {
  getVerse(reference: string | QuranVerseReference): Promise<QuranVerse | null>
  searchVerses(query: QuranSearchQuery): Promise<readonly QuranSearchResult[]>
  listChapters(): Promise<readonly QuranChapter[]>
  listTranslations(): Promise<readonly QuranTranslationResource[]>
}
