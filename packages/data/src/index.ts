import type { ContentItem, ContentKind, Playlist } from '@wilayah/domain'

export * from './quran'
export * from './corpus'
export * from './cloud'
export * from './supabase'

export interface ContentSearchQuery {
  term: string
  kinds?: readonly ContentKind[]
  workspaceId?: string
}

export interface ContentSearchResult {
  item: ContentItem
  matchedFields: readonly ('title' | 'segment' | 'tag' | 'source')[]
}

export interface ContentRepository {
  getContent(id: string): Promise<ContentItem | null>
  saveContent(item: ContentItem): Promise<ContentItem>
  searchContent(query: ContentSearchQuery): Promise<readonly ContentSearchResult[]>
}

export interface PlaylistRepository {
  getPlaylist(id: string): Promise<Playlist | null>
  savePlaylist(playlist: Playlist): Promise<Playlist>
}

export function createInMemoryContentRepository(
  seed: readonly ContentItem[] = [],
): ContentRepository {
  const itemsById = new Map(seed.map((item) => [item.id, item]))

  return {
    getContent(id) {
      return Promise.resolve(itemsById.get(id) ?? null)
    },
    saveContent(item) {
      itemsById.set(item.id, item)
      return Promise.resolve(item)
    },
    searchContent(query) {
      const normalizedTerm = query.term.trim().toLowerCase()

      if (!normalizedTerm) {
        return Promise.resolve([])
      }

      const results = [...itemsById.values()]
        .filter((item) => !query.kinds || query.kinds.includes(item.kind))
        .map((item) => ({ item, matchedFields: getMatchedFields(item, normalizedTerm) }))
        .filter((result) => result.matchedFields.length > 0)

      return Promise.resolve(results)
    },
  }
}

function getMatchedFields(
  item: ContentItem,
  normalizedTerm: string,
): ContentSearchResult['matchedFields'] {
  const fields: Array<ContentSearchResult['matchedFields'][number]> = []

  if (item.title.toLowerCase().includes(normalizedTerm)) {
    fields.push('title')
  }

  if (
    item.segments.some((segment) => segment.text.toLowerCase().includes(normalizedTerm))
  ) {
    fields.push('segment')
  }

  if (item.tags.some((tag) => tag.label.toLowerCase().includes(normalizedTerm))) {
    fields.push('tag')
  }

  if (item.source.label.toLowerCase().includes(normalizedTerm)) {
    fields.push('source')
  }

  return fields
}
