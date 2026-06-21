import { canAccessCorpusWork } from '@wilayah/domain'
import type { CorpusAccessContext, CorpusWork } from '@wilayah/domain'

export type {
  CorpusMatchedField,
  CorpusRepository,
  CorpusSearchQuery,
  CorpusSearchResult,
  CorpusSourceSummary,
} from './corpus-repository'
export {
  createQuranCorpusRepository,
  defaultQuranCorpusAccess,
  quranVerseToCorpusItem,
} from './quran-corpus-repository'
export { createAlKafiHadithFixture, createZiyaratAshuraFixture } from './fixtures'

export function filterVisibleCorpusWorks(
  works: readonly CorpusWork[],
  access: CorpusAccessContext,
): readonly CorpusWork[] {
  return works.filter((work) => canAccessCorpusWork(work, access))
}
