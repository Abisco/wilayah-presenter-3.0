import type { PhaseOneQuranLibrary } from './phase-one-content'
import {
  createVerseContentId,
  createVirtualBismillahContentId,
  getPhaseOneContentItem,
  parseQuranVerseContentId,
  parseVirtualBismillahContentId,
} from './phase-one-content'

export const defaultQuranBrowseContentId = 'quran:1:1'

export function getNextQuranBrowseContentId(
  currentContentId: string,
  library: PhaseOneQuranLibrary,
): string {
  const virtualBismillah = parseVirtualBismillahContentId(currentContentId)

  if (virtualBismillah) {
    return getExistingContentId(
      createVerseContentId(virtualBismillah.surahNumber, 1),
      currentContentId,
      library,
    )
  }

  const verseReference = parseQuranVerseContentId(currentContentId)

  if (!verseReference) {
    return defaultQuranBrowseContentId
  }

  const chapter = getChapter(library, verseReference.surahNumber)

  if (!chapter) {
    return currentContentId
  }

  if (verseReference.ayahNumber < chapter.totalVerses) {
    return getExistingContentId(
      createVerseContentId(verseReference.surahNumber, verseReference.ayahNumber + 1),
      currentContentId,
      library,
    )
  }

  const nextChapter = getChapter(library, verseReference.surahNumber + 1)

  if (!nextChapter) {
    return currentContentId
  }

  return getChapterStartContentId(nextChapter.number)
}

export function getPreviousQuranBrowseContentId(
  currentContentId: string,
  library: PhaseOneQuranLibrary,
): string {
  const virtualBismillah = parseVirtualBismillahContentId(currentContentId)

  if (virtualBismillah) {
    const previousChapter = getChapter(library, virtualBismillah.surahNumber - 1)

    if (!previousChapter) {
      return currentContentId
    }

    return getExistingContentId(
      createVerseContentId(previousChapter.number, previousChapter.totalVerses),
      currentContentId,
      library,
    )
  }

  const verseReference = parseQuranVerseContentId(currentContentId)

  if (!verseReference) {
    return defaultQuranBrowseContentId
  }

  if (verseReference.ayahNumber > 1) {
    return getExistingContentId(
      createVerseContentId(verseReference.surahNumber, verseReference.ayahNumber - 1),
      currentContentId,
      library,
    )
  }

  if (verseReference.surahNumber === 1) {
    return currentContentId
  }

  if (verseReference.surahNumber === 9) {
    const previousChapter = getChapter(library, 8)

    return previousChapter
      ? getExistingContentId(
          createVerseContentId(8, previousChapter.totalVerses),
          currentContentId,
          library,
        )
      : currentContentId
  }

  return createVirtualBismillahContentId(verseReference.surahNumber)
}

export function getChapterStartContentId(surahNumber: number): string {
  if (surahNumber === 1 || surahNumber === 9) {
    return createVerseContentId(surahNumber, 1)
  }

  return createVirtualBismillahContentId(surahNumber)
}

function getExistingContentId(
  nextContentId: string,
  fallbackContentId: string,
  library: PhaseOneQuranLibrary,
): string {
  return getPhaseOneContentItem(nextContentId, library)
    ? nextContentId
    : fallbackContentId
}

function getChapter(
  library: PhaseOneQuranLibrary,
  surahNumber: number,
): PhaseOneQuranLibrary['chapters'][number] | null {
  return library.chapters.find((chapter) => chapter.number === surahNumber) ?? null
}
