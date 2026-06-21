import type {
  CorpusAccessContext,
  CorpusContentItem,
  CorpusPassage,
  CorpusSource,
  CorpusWork,
  CorpusWorkKind,
  SourceKind,
} from '@wilayah/domain'

export interface CorpusSearchQuery {
  term: string
  limit?: number
  sourceKinds?: readonly SourceKind[]
  workKinds?: readonly CorpusWorkKind[]
}

export type CorpusMatchedField =
  | 'title'
  | 'reference'
  | 'source_text'
  | 'translation'
  | 'transliteration'
  | 'tag'
  | 'source'

export interface CorpusSearchResult {
  item: CorpusContentItem
  matchedFields: readonly CorpusMatchedField[]
}

export interface CorpusSourceSummary extends CorpusSource {
  id: string
  language?: string
}

export interface CorpusRepository {
  search(
    query: CorpusSearchQuery,
    access: CorpusAccessContext,
  ): Promise<readonly CorpusSearchResult[]>
  getItem(id: string, access: CorpusAccessContext): Promise<CorpusContentItem | null>
  getWork(id: string, access: CorpusAccessContext): Promise<CorpusWork | null>
  getPassage(id: string, access: CorpusAccessContext): Promise<CorpusPassage | null>
  listSources(access: CorpusAccessContext): Promise<readonly CorpusSourceSummary[]>
}
