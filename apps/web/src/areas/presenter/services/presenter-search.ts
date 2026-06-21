import type { ContentItem } from '@wilayah/domain'

export interface PresenterSearchResult {
  item: ContentItem
  matchedFields: readonly PresenterSearchMatchedField[]
}

export type PresenterSearchMatchedField = 'title' | 'segment' | 'source' | 'tag'
