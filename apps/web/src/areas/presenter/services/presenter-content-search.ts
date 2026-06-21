import type { PhaseOneQuranLibrary } from './phase-one-content'
import { searchPhaseOneContent } from './phase-one-content'
import type { PresenterCorpusLibrary } from './presenter-corpus-library'
import type { PresenterSearchResult } from './presenter-search'

const presenterSearchLimit = 25

export interface PresenterContentSearchLibrary {
  quran: PhaseOneQuranLibrary
  corpus: PresenterCorpusLibrary
}

export async function searchPresenterContentLibrary(
  term: string,
  library: PresenterContentSearchLibrary,
): Promise<readonly PresenterSearchResult[]> {
  const quranResults = searchPhaseOneContent(term, library.quran)
  const quranResultIds = new Set(quranResults.map((result) => result.item.id))
  const remainingLimit = Math.max(presenterSearchLimit - quranResults.length, 0)

  if (remainingLimit === 0) {
    return quranResults.slice(0, presenterSearchLimit)
  }

  const corpusResults = await library.corpus.searchContent({
    term,
    limit: presenterSearchLimit,
  })
  const uniqueCorpusResults = corpusResults.filter(
    (result) => !quranResultIds.has(result.item.id),
  )

  return [...quranResults, ...uniqueCorpusResults.slice(0, remainingLimit)]
}
