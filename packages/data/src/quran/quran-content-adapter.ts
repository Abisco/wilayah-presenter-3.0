import { createTextSegment } from '@wilayah/domain'
import type { ContentItem, ContentTag, SourceCitation } from '@wilayah/domain'

import { qaraiTranslationResource } from './quran-fixtures'
import type { QuranVerse } from './quran-types'

export interface QuranVerseContentOptions {
  translationResourceId?: string
  now?: string
}

export function quranVerseToContentItem(
  verse: QuranVerse,
  options: QuranVerseContentOptions = {},
): ContentItem {
  const translationResourceId =
    options.translationResourceId ?? qaraiTranslationResource.id
  const translation =
    verse.translations.find(
      (candidate) => candidate.resourceId === translationResourceId,
    ) ?? verse.translations[0]
  const now = options.now ?? new Date().toISOString()

  const segments = [
    createTextSegment({
      id: `${verse.reference.verseKey}:arabic`,
      role: 'primary',
      text: verse.arabicText,
      language: 'ar',
    }),
  ]

  if (translation) {
    segments.push(
      createTextSegment({
        id: `${verse.reference.verseKey}:${translation.resourceId}`,
        role: 'translation',
        text: translation.text,
        language: translation.language,
      }),
    )
  }

  return {
    id: `quran:${verse.reference.verseKey}`,
    kind: 'quran_verse',
    title: `${verse.chapter.nameTransliteration} ${verse.reference.verseKey}`,
    segments,
    source: createQuranSourceCitation(verse, translation),
    tags: createQuranTags(verse, translation?.language),
    moderationState: 'approved_public',
    createdAt: now,
    updatedAt: now,
    sequence: {
      id: 'quran',
      sortKey: `${String(verse.chapter.number).padStart(3, '0')}:${String(
        verse.reference.ayahNumber,
      ).padStart(3, '0')}`,
    },
  }
}

function createQuranSourceCitation(
  verse: QuranVerse,
  translation: QuranVerse['translations'][number] | undefined,
): SourceCitation {
  return {
    sourceKind: 'quran',
    label: translation
      ? `Qur'an ${verse.reference.verseKey}, ${translation.sourceLabel}`
      : `Qur'an ${verse.reference.verseKey}`,
    referenceLabel: verse.reference.verseKey,
    workLabel: verse.chapter.nameTransliteration,
    workSecondaryLabel: `(${verse.chapter.number}) ${verse.chapter.nameEnglish}`,
    sourceDetailLabel: translation ? `Quran - ${translation.translator}` : 'Quran',
    sourceId: translation
      ? `quran:${verse.reference.verseKey}:${translation.resourceId}`
      : `quran:${verse.reference.verseKey}`,
    ...(translation ? { translator: translation.translator } : {}),
  }
}

function createQuranTags(
  verse: QuranVerse,
  translationLanguage: string | undefined,
): readonly ContentTag[] {
  return [
    {
      id: `${verse.reference.verseKey}:tag:quran`,
      label: 'Quran',
      category: 'ritual',
    },
    {
      id: `${verse.reference.verseKey}:tag:surah`,
      label: verse.chapter.nameTransliteration,
      category: 'topic',
    },
    ...(translationLanguage
      ? [
          {
            id: `${verse.reference.verseKey}:tag:${translationLanguage}`,
            label: translationLanguage,
            category: 'language' as const,
          },
        ]
      : []),
  ]
}
