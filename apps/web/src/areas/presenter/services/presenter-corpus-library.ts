import {
  createAlKafiKnowledgeChapterFixtures,
  createCompositeCorpusRepository,
  createInMemoryCorpusRepository,
  createQuranCorpusRepository,
  createZiyaratAshuraFixtures,
} from '@wilayah/data/browser'
import type {
  CorpusRepository,
  CorpusSearchQuery,
  CorpusSourceSummary,
} from '@wilayah/data/browser'
import {
  guestCorpusAccess,
  type ContentItem,
  type CorpusAccessContext,
} from '@wilayah/domain'

import {
  corpusItemToPresenterContentItem,
  corpusSearchResultToPresenterSearchResult,
} from './corpus-presenter-adapter'
import type { PresenterSearchResult } from './presenter-search'

export interface PresenterCorpusLibrary {
  getContentItem(id: string): Promise<ContentItem | null>
  listSources(): Promise<readonly CorpusSourceSummary[]>
  searchContent(query: CorpusSearchQuery): Promise<readonly PresenterSearchResult[]>
}

interface CreatePresenterCorpusLibraryInput {
  repository?: CorpusRepository
  access?: CorpusAccessContext
}

interface CreateReviewPresenterCorpusLibraryInput {
  includeQuran?: boolean
}

const localReviewCorpusAccess: CorpusAccessContext = {
  ...guestCorpusAccess,
  includeDrafts: true,
}

export function createPresenterCorpusLibrary(
  input: CreatePresenterCorpusLibraryInput = {},
): PresenterCorpusLibrary {
  const repository = input.repository ?? createQuranCorpusRepository()
  const access = input.access ?? guestCorpusAccess

  return {
    async searchContent(query) {
      const results = await repository.search(query, access)

      return results.map((result) => corpusSearchResultToPresenterSearchResult(result))
    },

    async getContentItem(id) {
      const item = await repository.getItem(id, access)

      return item ? corpusItemToPresenterContentItem(item) : null
    },

    listSources() {
      return repository.listSources(access)
    },
  }
}

export async function searchPresenterCorpusContent(
  query: CorpusSearchQuery,
  library: PresenterCorpusLibrary = createPresenterCorpusLibrary(),
): Promise<readonly PresenterSearchResult[]> {
  return library.searchContent(query)
}

export async function getPresenterCorpusContentItem(
  id: string,
  library: PresenterCorpusLibrary = createPresenterCorpusLibrary(),
): Promise<ContentItem | null> {
  return library.getContentItem(id)
}

export function listPresenterCorpusSources(
  library: PresenterCorpusLibrary = createPresenterCorpusLibrary(),
): Promise<readonly CorpusSourceSummary[]> {
  return library.listSources()
}

export function createReviewPresenterCorpusLibrary(
  input: CreateReviewPresenterCorpusLibraryInput = {},
): PresenterCorpusLibrary {
  return createPresenterCorpusLibrary({
    repository: createReviewCorpusRepository(input),
    access: localReviewCorpusAccess,
  })
}

export function createReviewCorpusRepository(
  input: CreateReviewPresenterCorpusLibraryInput = {},
): CorpusRepository {
  const includeQuran = input.includeQuran ?? true

  return createCompositeCorpusRepository({
    repositories: [
      ...(includeQuran ? [createQuranCorpusRepository()] : []),
      createInMemoryCorpusRepository({
        items: [
          ...createZiyaratAshuraFixtures(),
          ...createAlKafiKnowledgeChapterFixtures(),
        ],
      }),
    ],
  })
}
