import { canAccessCorpusWork } from '@wilayah/domain'
import type { CorpusAccessContext, CorpusWork } from '@wilayah/domain'

export function filterVisibleCorpusWorks(
  works: readonly CorpusWork[],
  access: CorpusAccessContext,
): readonly CorpusWork[] {
  return works.filter((work) => canAccessCorpusWork(work, access))
}
