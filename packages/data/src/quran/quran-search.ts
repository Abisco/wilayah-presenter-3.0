import type { QuranSearchResult, QuranVerse, QuranVerseReference } from './quran-types'

const referencePattern = /^\s*(\d{1,3})\s*[:.]\s*(\d{1,3})\s*$/

export function parseQuranVerseReference(term: string): QuranVerseReference | null {
  const match = referencePattern.exec(term)

  if (!match) {
    return null
  }

  const surahNumber = Number(match[1])
  const ayahNumber = Number(match[2])

  if (!Number.isInteger(surahNumber) || !Number.isInteger(ayahNumber)) {
    return null
  }

  if (surahNumber < 1 || surahNumber > 114 || ayahNumber < 1) {
    return null
  }

  return {
    surahNumber,
    ayahNumber,
    verseKey: createVerseKey(surahNumber, ayahNumber),
  }
}

export function normalizeQuranSearchTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىيی]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
}

export function createVerseKey(surahNumber: number, ayahNumber: number): string {
  return `${surahNumber}:${ayahNumber}`
}

export function getQuranMatchedFields(
  verse: QuranVerse,
  normalizedTerm: string,
): QuranSearchResult['matchedFields'] {
  const fields: Array<QuranSearchResult['matchedFields'][number]> = []
  const parsedReference = parseQuranVerseReference(normalizedTerm)

  if (parsedReference?.verseKey === verse.reference.verseKey) {
    fields.push('reference')
  }

  const chapterText = normalizeQuranSearchTerm(
    [
      verse.chapter.nameTransliteration,
      verse.chapter.nameEnglish,
      verse.chapter.nameArabic,
      `surah ${verse.chapter.number}`,
    ].join(' '),
  )

  if (chapterText.includes(normalizedTerm)) {
    fields.push('chapter')
  }

  if (normalizeQuranSearchTerm(verse.arabicText).includes(normalizedTerm)) {
    fields.push('arabic')
  }

  if (
    verse.translations.some((translation) =>
      normalizeQuranSearchTerm(translation.text).includes(normalizedTerm),
    )
  ) {
    fields.push('translation')
  }

  return fields
}
