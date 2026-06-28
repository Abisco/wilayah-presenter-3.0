import { describe, expect, it } from 'vitest'

import { createCorpusId, guestCorpusAccess } from '@wilayah/domain'
import type { CorpusContentItem } from '@wilayah/domain'

import {
  createBackendPreferredCorpusRepository,
  createCacheFirstCorpusRepository,
  createInMemoryCorpusCacheRepository,
} from './corpus-cache-repository'
import type { CorpusManifest } from './corpus-manifest'
import type { CorpusRepository } from './corpus-repository'
import { createInMemoryCorpusRepository } from './corpus-search'

describe('corpus cache repository', () => {
  it('stores a manifest-backed corpus snapshot behind the repository boundary', async () => {
    const cachedItem = createCorpusItem({
      slug: 'cached-ashura',
      title: 'Cached Ziyarat Ashura',
      text: 'Peace be upon Husayn from the cache',
    })
    const cache = createInMemoryCorpusCacheRepository()

    await cache.saveSnapshot({
      manifest,
      items: [cachedItem],
    })

    await expect(cache.getManifest()).resolves.toEqual(manifest)
    await expect(cache.listItems()).resolves.toEqual([cachedItem])
    await expect(cache.getItem(cachedItem.id, guestCorpusAccess)).resolves.toEqual(
      cachedItem,
    )
    await expect(cache.search({ term: 'cache' }, guestCorpusAccess)).resolves.toEqual([
      {
        item: cachedItem,
        matchedFields: ['title', 'source_text'],
      },
    ])
  })

  it('prefers fresh cache hits before static fallback results', async () => {
    const cachedItem = createCorpusItem({
      slug: 'shared',
      title: 'Cached Ashura',
      text: 'shared ashura text',
    })
    const staticItem = createCorpusItem({
      slug: 'static-shared',
      title: 'Static Ashura',
      text: 'shared ashura text',
    })
    const repository = createCacheFirstCorpusRepository({
      cache: createInMemoryCorpusCacheRepository({
        manifest,
        items: [cachedItem],
      }),
      fallback: createInMemoryCorpusRepository({ items: [staticItem] }),
    })

    const results = await repository.search({ term: 'ashura' }, guestCorpusAccess)

    expect(results.map((result) => result.item.work.title)).toEqual(['Cached Ashura'])
  })

  it('falls back when a fresh cache misses a requested item', async () => {
    const cachedItem = createCorpusItem({
      slug: 'cached-kumayl',
      title: 'Cached Dua Kumayl',
      text: 'cached only',
    })
    const staticItem = createCorpusItem({
      slug: 'static-ashura',
      title: 'Static Ashura',
      text: 'static only',
    })
    const repository = createCacheFirstCorpusRepository({
      cache: createInMemoryCorpusCacheRepository({
        manifest,
        items: [cachedItem],
      }),
      fallback: createInMemoryCorpusRepository({ items: [staticItem] }),
    })

    await expect(
      repository.search({ term: 'static only' }, guestCorpusAccess),
    ).resolves.toEqual([
      {
        item: staticItem,
        matchedFields: ['source_text'],
      },
    ])
  })

  it('skips stale cache snapshots instead of returning old corpus items', async () => {
    const cachedItem = createCorpusItem({
      slug: 'same-id',
      title: 'Stale cached title',
      text: 'old text',
    })
    const staticItem = {
      ...cachedItem,
      work: {
        ...cachedItem.work,
        title: 'Fresh static title',
      },
    }
    const repository = createCacheFirstCorpusRepository({
      cache: createInMemoryCorpusCacheRepository({
        manifest: {
          ...manifest,
          datasetVersion: 'old-seed',
        },
        items: [cachedItem],
      }),
      fallback: createInMemoryCorpusRepository({ items: [staticItem] }),
      manifestOptions: {
        expectedDatasetVersion: manifest.datasetVersion,
      },
    })

    await expect(repository.getItem(cachedItem.id, guestCorpusAccess)).resolves.toEqual(
      staticItem,
    )
  })

  it('skips cache snapshots when the manifest is missing', async () => {
    const cachedItem = createCorpusItem({
      slug: 'cached-only',
      title: 'Cached-only title',
      text: 'cached-only text',
    })
    const staticItem = createCorpusItem({
      slug: 'static-only',
      title: 'Static-only title',
      text: 'static-only text',
    })
    const repository = createCacheFirstCorpusRepository({
      cache: createInMemoryCorpusCacheRepository({
        items: [cachedItem],
      }),
      fallback: createInMemoryCorpusRepository({ items: [staticItem] }),
    })

    await expect(
      repository.search({ term: 'cached-only text' }, guestCorpusAccess),
    ).resolves.toEqual([])
    await expect(
      repository.search({ term: 'static-only text' }, guestCorpusAccess),
    ).resolves.toEqual([
      {
        item: staticItem,
        matchedFields: ['source_text'],
      },
    ])
  })

  it('prefers backend results and saves them into the cache', async () => {
    const backendItem = createCorpusItem({
      slug: 'backend-ashura',
      title: 'Backend Ashura',
      text: 'backend text',
    })
    const cache = createInMemoryCorpusCacheRepository()
    const repository = createBackendPreferredCorpusRepository({
      backend: createInMemoryCorpusRepository({ items: [backendItem] }),
      cache,
      staticFallback: createInMemoryCorpusRepository({ items: [] }),
      datasetVersion: 'phase-6-test-seed',
      now: () => new Date('2026-06-23T01:00:00.000Z'),
    })

    await expect(
      repository.search({ term: 'backend text' }, guestCorpusAccess),
    ).resolves.toEqual([
      {
        item: backendItem,
        matchedFields: ['source_text'],
      },
    ])
    await expect(cache.listItems()).resolves.toEqual([backendItem])
    await expect(cache.getManifest()).resolves.toMatchObject({
      datasetVersion: 'phase-6-test-seed',
      generatedAt: '2026-06-23T01:00:00.000Z',
      totalItemCount: 1,
    })
  })

  it('uses fresh cache when backend reads fail', async () => {
    const cachedItem = createCorpusItem({
      slug: 'cached-ashura',
      title: 'Cached Ashura',
      text: 'cached ashura text',
    })
    const staticItem = createCorpusItem({
      slug: 'static-ashura',
      title: 'Static Ashura',
      text: 'cached ashura text',
    })
    const repository = createBackendPreferredCorpusRepository({
      backend: createThrowingCorpusRepository(),
      cache: createInMemoryCorpusCacheRepository({
        manifest,
        items: [cachedItem],
      }),
      staticFallback: createInMemoryCorpusRepository({ items: [staticItem] }),
    })

    await expect(
      repository.search({ term: 'cached ashura' }, guestCorpusAccess),
    ).resolves.toEqual([
      {
        item: cachedItem,
        matchedFields: ['title', 'source_text'],
      },
    ])
  })

  it('uses static fallback when backend fails and cache is stale', async () => {
    const cachedItem = createCorpusItem({
      slug: 'cached-ashura',
      title: 'Cached Ashura',
      text: 'ashura text',
    })
    const staticItem = {
      ...cachedItem,
      work: {
        ...cachedItem.work,
        title: 'Static Ashura',
      },
    }
    const repository = createBackendPreferredCorpusRepository({
      backend: createThrowingCorpusRepository(),
      cache: createInMemoryCorpusCacheRepository({
        manifest: {
          ...manifest,
          datasetVersion: 'old-seed',
        },
        items: [cachedItem],
      }),
      staticFallback: createInMemoryCorpusRepository({ items: [staticItem] }),
      manifestOptions: {
        expectedDatasetVersion: manifest.datasetVersion,
      },
    })

    await expect(repository.getItem(cachedItem.id, guestCorpusAccess)).resolves.toEqual(
      staticItem,
    )
  })
})

const manifest = {
  schemaVersion: 1,
  datasetVersion: 'phase-6-test-seed',
  generatedAt: '2026-06-23T00:00:00.000Z',
  totalItemCount: 1,
  coverage: [
    {
      sourceKind: 'quran',
      workKind: 'quran',
      itemCount: 1,
    },
  ],
} satisfies CorpusManifest

function createCorpusItem(input: {
  slug: string
  title: string
  text: string
}): CorpusContentItem {
  const workId = createCorpusId('quran', input.slug, 'work')
  const passageId = createCorpusId('quran', input.slug, 'passage')

  return {
    id: createCorpusId('quran', input.slug, 'item'),
    work: {
      id: workId,
      kind: 'quran',
      title: input.title,
      source: {
        sourceKind: 'quran',
        name: 'Quran',
        citationLabel: 'Quran',
        usage: 'approved_public',
      },
      tags: [],
      moderationState: 'approved_public',
      owner: { type: 'public' },
      language: 'ar',
    },
    passage: {
      id: passageId,
      workId,
      kind: 'quran_verse',
      referenceLabel: 'Sample 1',
      sortKey: '001:001',
      lines: [
        {
          id: createCorpusId('quran', input.slug, 'line', '1'),
          role: 'source',
          text: input.text,
          language: 'ar',
          direction: 'rtl',
        },
      ],
      translations: [],
      tags: [],
    },
  }
}

function createThrowingCorpusRepository(): CorpusRepository {
  return {
    search() {
      return Promise.reject(new Error('Backend unavailable'))
    },
    getItem() {
      return Promise.reject(new Error('Backend unavailable'))
    },
    getWork() {
      return Promise.reject(new Error('Backend unavailable'))
    },
    getPassage() {
      return Promise.reject(new Error('Backend unavailable'))
    },
    listSources() {
      return Promise.reject(new Error('Backend unavailable'))
    },
  }
}
