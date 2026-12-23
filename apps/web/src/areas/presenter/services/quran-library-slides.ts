import type { ContentItem } from '@wilayah/domain'

import type { PhaseOneQuranLibrary } from './phase-one-content'
import {
  createVirtualBismillahContentId,
  getPhaseOneContentItem,
  parseQuranVerseContentId,
  parseVirtualBismillahContentId,
} from './phase-one-content'

export interface QuranSurahOption {
  label: string
  number: number
  totalVerses: number
}

export interface QuranSurahSlides {
  /** Verses the surah has, so a short list can say how much is missing. */
  expectedVerses: number
  missingVerses: number
  slides: readonly ContentItem[]
  surahNumber: number
}

// Al-Fatihah has its Bismillah as verse 1 and At-Tawbah has none, so neither gets the
// virtual one that the arrows step through for every other surah.
function hasVirtualBismillah(surahNumber: number): boolean {
  return surahNumber !== 1 && surahNumber !== 9
}

/** Verses in the whole Quran, so a library that failed to load can say how much it lacks. */
export const quranTotalVerses = 6236

export function countLoadedQuranVerses(quran: PhaseOneQuranLibrary): number {
  return quran.items.filter((item) => parseQuranVerseContentId(item.id) !== null).length
}

export function getQuranSurahOfContentId(contentId: string): number | null {
  return (
    parseQuranVerseContentId(contentId)?.surahNumber ??
    parseVirtualBismillahContentId(contentId)?.surahNumber ??
    null
  )
}

export function buildQuranSurahOptions(
  quran: PhaseOneQuranLibrary,
): readonly QuranSurahOption[] {
  return quran.chapters.map((chapter) => ({
    label: `${chapter.number}. ${chapter.nameTransliteration} (${chapter.totalVerses})`,
    number: chapter.number,
    totalVerses: chapter.totalVerses,
  }))
}

/**
 * Every slide the arrows can land on in one surah, in order: the virtual Bismillah, then
 * each verse. A verse the library does not hold is counted as missing, never skipped silently.
 */
export function buildQuranSurahSlides(
  quran: PhaseOneQuranLibrary,
  surahNumber: number,
): QuranSurahSlides {
  const chapter = quran.chapters.find((candidate) => candidate.number === surahNumber)

  if (!chapter) {
    return { expectedVerses: 0, missingVerses: 0, slides: [], surahNumber }
  }

  const versesByAyah = new Map<number, ContentItem>()

  for (const item of quran.items) {
    const reference = parseQuranVerseContentId(item.id)

    if (reference?.surahNumber === surahNumber) {
      versesByAyah.set(reference.ayahNumber, item)
    }
  }

  const verses: ContentItem[] = []
  let missingVerses = 0

  for (let ayah = 1; ayah <= chapter.totalVerses; ayah += 1) {
    const verse = versesByAyah.get(ayah)

    if (verse) {
      verses.push(verse)
    } else {
      missingVerses += 1
    }
  }

  const bismillah = hasVirtualBismillah(surahNumber)
    ? getPhaseOneContentItem(createVirtualBismillahContentId(surahNumber), quran)
    : null

  return {
    expectedVerses: chapter.totalVerses,
    missingVerses,
    slides: bismillah ? [bismillah, ...verses] : verses,
    surahNumber,
  }
}
