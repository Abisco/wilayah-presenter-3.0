import {
  canAccessCorpusWork,
  createCorpusId,
  guestCorpusAccess,
  type CorpusAccessContext,
  type CorpusContentItem,
  type CorpusLine,
  type CorpusPassage,
  type CorpusSource,
  type CorpusTag,
  type CorpusTranslation,
  type CorpusWork,
} from '@wilayah/domain'

import { createInMemoryQuranRepository } from '../quran/quran-repository'
import type {
  QuranChapter,
  QuranRepository,
  QuranSearchResult,
  QuranTranslationResource,
  QuranVerse,
  QuranVerseTranslation,
} from '../quran/quran-types'
import type {
  CorpusMatchedField,
  CorpusRepository,
  CorpusSourceSummary,
} from './corpus-repository'

export interface CreateQuranCorpusRepositoryInput {
  quranRepository?: QuranRepository
}

export function createQuranCorpusRepository(
  input: CreateQuranCorpusRepositoryInput = {},
): CorpusRepository {
  const quranRepository = input.quranRepository ?? createInMemoryQuranRepository()

  return {
    async search(query, access) {
      if (query.sourceKinds && !query.sourceKinds.includes('quran')) {
        return []
      }

      if (query.workKinds && !query.workKinds.includes('quran')) {
        return []
      }

      const results = await quranRepository.searchVerses({
        term: query.term,
        ...(query.limit === undefined ? {} : { limit: query.limit }),
      })
      const items = results.map((result) => ({
        item: quranSearchResultToCorpusItem(result),
        matchedFields: mapQuranMatchedFields(result.matchedFields),
      }))

      return items.filter((result) => canAccessCorpusWork(result.item.work, access))
    },

    async getItem(id, access) {
      const verse = await quranRepository.getVerse(stripCorpusIdPrefix(id))

      if (!verse) {
        return null
      }

      const item = quranVerseToCorpusItem(verse)

      return canAccessCorpusWork(item.work, access) ? item : null
    },

    async getWork(id, access) {
      const chapter = await getQuranChapter(quranRepository, id)

      if (!chapter) {
        return null
      }

      const work = quranChapterToCorpusWork(chapter)

      return canAccessCorpusWork(work, access) ? work : null
    },

    async getPassage(id, access) {
      const item = await this.getItem(id, access)

      return item?.passage ?? null
    },

    async listSources(access) {
      if (!access.public) {
        return []
      }

      const translations = await quranRepository.listTranslations()

      return [
        createQuranArabicSourceSummary(),
        ...translations.map(quranTranslationResourceToSourceSummary),
      ]
    },
  }
}

export function quranVerseToCorpusItem(verse: QuranVerse): CorpusContentItem {
  const work = quranChapterToCorpusWork(verse.chapter)
  const passage = quranVerseToCorpusPassage(verse, work)

  return {
    id: passage.id,
    work,
    passage,
  }
}

function quranSearchResultToCorpusItem(result: QuranSearchResult): CorpusContentItem {
  return quranVerseToCorpusItem(result.verse)
}

function quranChapterToCorpusWork(chapter: QuranChapter): CorpusWork {
  const workId = createCorpusId('quran', String(chapter.number))

  return {
    id: workId,
    kind: 'quran',
    title: chapter.nameTransliteration,
    subtitle: `(${chapter.number}) ${chapter.nameEnglish}`,
    language: 'ar',
    source: createQuranArabicSource(),
    tags: [
      createCorpusTag(workId, 'quran', 'Quran', 'ritual'),
      createCorpusTag(workId, 'surah', chapter.nameTransliteration, 'topic'),
    ],
    moderationState: 'approved_public',
    owner: { type: 'public' },
  }
}

function quranVerseToCorpusPassage(verse: QuranVerse, work: CorpusWork): CorpusPassage {
  const passageId = createCorpusId(
    'quran',
    String(verse.reference.surahNumber),
    String(verse.reference.ayahNumber),
  )

  return {
    id: passageId,
    workId: work.id,
    kind: 'quran_verse',
    referenceLabel: verse.reference.verseKey,
    sortKey: createQuranSortKey(verse),
    lines: [
      {
        id: createCorpusId(passageId, 'source', 'ar'),
        role: 'source',
        text: verse.arabicText,
        language: 'ar',
        direction: 'rtl',
      },
    ],
    translations: verse.translations.map((translation) =>
      quranVerseTranslationToCorpusTranslation(passageId, translation),
    ),
    tags: work.tags,
    presentation: {
      defaultOutputLook: 'lower-third',
      preferredLineCount: 2,
    },
  }
}

function quranVerseTranslationToCorpusTranslation(
  passageId: string,
  translation: QuranVerseTranslation,
): CorpusTranslation {
  const source = quranVerseTranslationToCorpusSource(translation)
  const line: CorpusLine = {
    id: createCorpusId(passageId, 'translation', translation.resourceId),
    role: 'translation',
    text: translation.text,
    language: translation.language,
    direction: translation.direction,
  }

  return {
    id: createCorpusId(passageId, 'translation-layer', translation.resourceId),
    language: translation.language,
    direction: translation.direction,
    source,
    lines: [line],
    translator: translation.translator,
  }
}

function createQuranArabicSource(): CorpusSource {
  return {
    sourceKind: 'quran',
    name: 'Quran',
    citationLabel: 'Quran Arabic text',
    usage: 'approved_public',
  }
}

function quranVerseTranslationToCorpusSource(
  translation: QuranVerseTranslation,
): CorpusSource {
  return {
    sourceKind: 'quran',
    name: translation.sourceLabel,
    citationLabel: translation.sourceLabel,
    translator: translation.translator,
    usage: 'approved_public',
  }
}

function createQuranArabicSourceSummary(): CorpusSourceSummary {
  return {
    id: 'quran:arabic',
    ...createQuranArabicSource(),
    language: 'ar',
  }
}

function quranTranslationResourceToSourceSummary(
  translation: QuranTranslationResource,
): CorpusSourceSummary {
  return {
    id: createCorpusId('quran', 'translation', translation.id),
    sourceKind: 'quran',
    name: translation.name,
    citationLabel: translation.sourceLabel,
    translator: translation.translator,
    usage: 'approved_public',
    language: translation.language,
  }
}

function createCorpusTag(
  parentId: string,
  id: string,
  label: string,
  category: CorpusTag['category'],
): CorpusTag {
  return {
    id: createCorpusId(parentId, 'tag', id),
    label,
    category,
  }
}

function mapQuranMatchedFields(
  fields: QuranSearchResult['matchedFields'],
): readonly CorpusMatchedField[] {
  return fields.map((field) => {
    if (field === 'arabic') {
      return 'source_text'
    }

    if (field === 'chapter') {
      return 'title'
    }

    return field
  })
}

async function getQuranChapter(
  quranRepository: QuranRepository,
  id: string,
): Promise<QuranChapter | null> {
  const chapterNumber = parseQuranChapterId(id)

  if (chapterNumber === null) {
    return null
  }

  const chapters = await quranRepository.listChapters()

  return chapters.find((chapter) => chapter.number === chapterNumber) ?? null
}

function parseQuranChapterId(id: string): number | null {
  const normalized = stripCorpusIdPrefix(id)
  const chapterNumber = Number(normalized)

  if (!Number.isInteger(chapterNumber) || chapterNumber < 1 || chapterNumber > 114) {
    return null
  }

  return chapterNumber
}

function stripCorpusIdPrefix(id: string): string {
  return id.startsWith('quran:') ? id.slice('quran:'.length) : id
}

function createQuranSortKey(verse: QuranVerse): string {
  return `${String(verse.reference.surahNumber).padStart(3, '0')}:${String(
    verse.reference.ayahNumber,
  ).padStart(3, '0')}`
}

export const defaultQuranCorpusAccess: CorpusAccessContext = guestCorpusAccess
