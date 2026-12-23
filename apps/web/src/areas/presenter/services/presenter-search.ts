import type { ContentItem, CorpusWorkKind } from '@wilayah/domain'

export interface PresenterSearchResult {
  item: ContentItem
  matchedFields: readonly PresenterSearchMatchedField[]
}

export type PresenterSearchMatchedField = 'title' | 'segment' | 'source' | 'tag'

export type PresenterSearchScope =
  | 'all'
  | 'quran'
  | 'duas'
  | 'notices'
  | 'dua-ziyarat'
  | 'hadith'
  | 'created'

/** What a search scope looks at. A Library tab carries its own, so a new tab needs no search change. */
export interface PresenterSearchProfile {
  /** Works asked of the corpus, before the limit, so other works cannot fill the slots. */
  corpusWorkKinds: readonly CorpusWorkKind[] | 'all' | null
  /** Kinds a merged result may have, so a cloud corpus cannot leak another kind in. */
  kinds:
    | { only: readonly ContentItem['kind'][] }
    | { except: readonly ContentItem['kind'][] }
    | null
  searchLocal: boolean
  searchQuran: boolean
}

export interface PresenterSearchOptions {
  scope?: PresenterSearchScope
}
