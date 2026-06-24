import { describe, expect, it } from 'vitest'

import type { ContentItem } from '@wilayah/domain'

import { createResilientPresenterCorpusLibrary } from './cloud-presenter-corpus-library'
import type { PresenterCorpusLibrary } from './presenter-corpus-library'
import type { PresenterSearchResult } from './presenter-search'

describe('resilient presenter corpus library', () => {
  it('uses fallback search results when cloud search fails', async () => {
    const fallbackItem = createContentItem('fallback:ashura', 'Ziyarat Ashura')
    const library = createResilientPresenterCorpusLibrary({
      primary: createThrowingLibrary(),
      fallback: createStaticLibrary([fallbackItem]),
      timeoutMs: 10,
    })

    await expect(library.searchContent({ term: 'Ashura' })).resolves.toMatchObject([
      {
        item: {
          id: 'fallback:ashura',
        },
      },
    ])
  })

  it('prefers cloud results when cloud and fallback return the same item id', async () => {
    const library = createResilientPresenterCorpusLibrary({
      primary: createStaticLibrary([
        {
          item: createContentItem('corpus:1', 'Cloud Ziyarat Ashura'),
          matchedFields: ['source'],
        },
      ]),
      fallback: createStaticLibrary([
        {
          item: createContentItem('corpus:1', 'Local Ziyarat Ashura'),
          matchedFields: ['tag'],
        },
      ]),
      timeoutMs: 10,
    })

    await expect(library.searchContent({ term: 'Ashura' })).resolves.toMatchObject([
      {
        item: {
          id: 'corpus:1',
          title: 'Cloud Ziyarat Ashura',
        },
        matchedFields: ['source'],
      },
    ])
  })

  it('falls back for item lookup when cloud has no matching item', async () => {
    const fallbackItem = createContentItem('fallback:hadith', 'Al-Kafi')
    const library = createResilientPresenterCorpusLibrary({
      primary: createStaticLibrary([]),
      fallback: createStaticLibrary([fallbackItem]),
      timeoutMs: 10,
    })

    await expect(library.getContentItem('fallback:hadith')).resolves.toMatchObject({
      id: 'fallback:hadith',
      title: 'Al-Kafi',
    })
  })
})

function createStaticLibrary(
  input: readonly (ContentItem | PresenterSearchResult)[],
): PresenterCorpusLibrary {
  const results = input.map((entry) =>
    'item' in entry ? entry : { item: entry, matchedFields: ['title'] as const },
  )
  const items = results.map((result) => result.item)

  return {
    searchContent() {
      return Promise.resolve(results)
    },
    getContentItem(id) {
      return Promise.resolve(items.find((item) => item.id === id) ?? null)
    },
    listSources() {
      return Promise.resolve([
        {
          id: 'test:source',
          sourceKind: 'curated_shia_library',
          name: 'Test source',
          citationLabel: 'Test source',
        },
      ])
    },
  }
}

function createThrowingLibrary(): PresenterCorpusLibrary {
  return {
    searchContent() {
      return Promise.reject(new Error('Cloud unavailable'))
    },
    getContentItem() {
      return Promise.reject(new Error('Cloud unavailable'))
    },
    listSources() {
      return Promise.reject(new Error('Cloud unavailable'))
    },
  }
}

function createContentItem(id: string, title: string): ContentItem {
  return {
    id,
    kind: 'ziyarat',
    title,
    segments: [
      {
        id: `${id}:segment:1`,
        role: 'translation',
        text: title,
        language: 'en',
        direction: 'ltr',
      },
    ],
    source: {
      sourceKind: 'curated_shia_library',
      label: 'Test source',
    },
    tags: [],
    moderationState: 'approved_public',
    createdAt: '2026-06-22T00:00:00.000Z',
    updatedAt: '2026-06-22T00:00:00.000Z',
  }
}
