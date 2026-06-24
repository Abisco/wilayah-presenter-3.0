import type {
  CorpusContentItem,
  CorpusPassage,
  CorpusWork,
} from '@wilayah/domain'

import {
  evaluateCorpusManifest,
  type CorpusManifest,
  type CorpusManifestEvaluationOptions,
} from './corpus-manifest'
import type {
  CorpusRepository,
  CorpusSearchResult,
  CorpusSourceSummary,
} from './corpus-repository'
import { createInMemoryCorpusRepository } from './corpus-search'

export interface CorpusCacheSnapshot {
  manifest: CorpusManifest
  items: readonly CorpusContentItem[]
}

export interface CorpusCacheRepository extends CorpusRepository {
  getManifest(): Promise<CorpusManifest | null>
  listItems(): Promise<readonly CorpusContentItem[]>
  saveSnapshot(snapshot: CorpusCacheSnapshot): Promise<void>
  clear(): Promise<void>
}

export interface CreateInMemoryCorpusCacheRepositoryInput {
  manifest?: CorpusManifest
  items?: readonly CorpusContentItem[]
}

export interface CreateCacheFirstCorpusRepositoryInput {
  cache: CorpusCacheRepository
  fallback: CorpusRepository
  manifestOptions?: CorpusManifestEvaluationOptions
}

export interface CreateBackendPreferredCorpusRepositoryInput {
  backend: CorpusRepository
  cache: CorpusCacheRepository
  staticFallback: CorpusRepository
  datasetVersion?: string
  manifestOptions?: CorpusManifestEvaluationOptions
  now?: () => Date
}

export function createInMemoryCorpusCacheRepository(
  input: CreateInMemoryCorpusCacheRepositoryInput = {},
): CorpusCacheRepository {
  let manifest = input.manifest ?? null
  let items = [...(input.items ?? [])]

  return {
    getManifest() {
      return Promise.resolve(manifest)
    },

    listItems() {
      return Promise.resolve(items)
    },

    saveSnapshot(snapshot) {
      manifest = snapshot.manifest
      items = [...snapshot.items]
      return Promise.resolve()
    },

    clear() {
      manifest = null
      items = []
      return Promise.resolve()
    },

    search(query, access) {
      return createCacheReader(items).search(query, access)
    },

    getItem(id, access) {
      return createCacheReader(items).getItem(id, access)
    },

    getWork(id, access) {
      return createCacheReader(items).getWork(id, access)
    },

    getPassage(id, access) {
      return createCacheReader(items).getPassage(id, access)
    },

    listSources(access) {
      return createCacheReader(items).listSources(access)
    },
  }
}

export function createBackendPreferredCorpusRepository(
  input: CreateBackendPreferredCorpusRepositoryInput,
): CorpusRepository {
  return {
    async search(query, access) {
      const backendResults = await tryRead(() => input.backend.search(query, access))

      if (backendResults.length > 0) {
        await appendCacheItems(
          input,
          backendResults.map((result) => result.item),
        )
        return backendResults
      }

      const fallback = createStaticFallbackCorpusRepository(input)

      return fallback.search(query, access)
    },

    async getItem(id, access) {
      const backendItem = await tryReadNullable(() => input.backend.getItem(id, access))

      if (backendItem) {
        await appendCacheItems(input, [backendItem])
        return backendItem
      }

      return createStaticFallbackCorpusRepository(input).getItem(id, access)
    },

    async getWork(id, access) {
      const backendWork = await tryReadNullable(() => input.backend.getWork(id, access))

      if (backendWork) {
        return backendWork
      }

      return createStaticFallbackCorpusRepository(input).getWork(id, access)
    },

    async getPassage(id, access) {
      const backendPassage = await tryReadNullable(() =>
        input.backend.getPassage(id, access),
      )

      if (backendPassage) {
        return backendPassage
      }

      return createStaticFallbackCorpusRepository(input).getPassage(id, access)
    },

    async listSources(access) {
      const backendSources = await tryRead(() => input.backend.listSources(access))

      if (backendSources.length > 0) {
        return backendSources
      }

      return createStaticFallbackCorpusRepository(input).listSources(access)
    },
  }
}

export function createCacheFirstCorpusRepository(
  input: CreateCacheFirstCorpusRepositoryInput,
): CorpusRepository {
  return {
    async search(query, access) {
      return readCacheThenFallback({
        input,
        readCache: (cache) => cache.search(query, access),
        readFallback: (fallback) => fallback.search(query, access),
        hasCacheHit: hasSearchResults,
      })
    },

    async getItem(id, access) {
      return readCacheThenFallback({
        input,
        readCache: (cache) => cache.getItem(id, access),
        readFallback: (fallback) => fallback.getItem(id, access),
        hasCacheHit: hasValue,
      })
    },

    async getWork(id, access) {
      return readCacheThenFallback({
        input,
        readCache: (cache) => cache.getWork(id, access),
        readFallback: (fallback) => fallback.getWork(id, access),
        hasCacheHit: hasValue,
      })
    },

    async getPassage(id, access) {
      return readCacheThenFallback({
        input,
        readCache: (cache) => cache.getPassage(id, access),
        readFallback: (fallback) => fallback.getPassage(id, access),
        hasCacheHit: hasValue,
      })
    },

    async listSources(access) {
      return readCacheThenFallback({
        input,
        readCache: (cache) => cache.listSources(access),
        readFallback: (fallback) => fallback.listSources(access),
        hasCacheHit: hasSourceSummaries,
      })
    },
  }
}

interface ReadCacheThenFallbackInput<TValue> {
  input: CreateCacheFirstCorpusRepositoryInput
  readCache: (cache: CorpusCacheRepository) => Promise<TValue>
  readFallback: (fallback: CorpusRepository) => Promise<TValue>
  hasCacheHit: (value: TValue) => boolean
}

async function readCacheThenFallback<TValue>({
  input,
  readCache,
  readFallback,
  hasCacheHit,
}: ReadCacheThenFallbackInput<TValue>): Promise<TValue> {
  if (await canReadCorpusCache(input.cache, input.manifestOptions)) {
    const cachedValue = await readCache(input.cache)

    if (hasCacheHit(cachedValue)) {
      return cachedValue
    }
  }

  return readFallback(input.fallback)
}

async function canReadCorpusCache(
  cache: CorpusCacheRepository,
  options: CorpusManifestEvaluationOptions | undefined,
): Promise<boolean> {
  const evaluation = evaluateCorpusManifest(await cache.getManifest(), options)

  return evaluation.status === 'fresh'
}

function createCacheReader(items: readonly CorpusContentItem[]): CorpusRepository {
  return createInMemoryCorpusRepository({ items })
}

function createStaticFallbackCorpusRepository(
  input: CreateBackendPreferredCorpusRepositoryInput,
): CorpusRepository {
  return createCacheFirstCorpusRepository({
    cache: input.cache,
    fallback: input.staticFallback,
    ...(input.manifestOptions ? { manifestOptions: input.manifestOptions } : {}),
  })
}

async function appendCacheItems(
  input: CreateBackendPreferredCorpusRepositoryInput,
  items: readonly CorpusContentItem[],
): Promise<void> {
  const itemsById = new Map(
    (await input.cache.listItems()).map((item) => [item.id, item]),
  )

  for (const item of items) {
    itemsById.set(item.id, item)
  }

  const nextItems = [...itemsById.values()]

  await input.cache.saveSnapshot({
    manifest: createRuntimeCorpusManifest({
      datasetVersion: input.datasetVersion ?? 'phase-6-runtime-cache',
      generatedAt: (input.now ?? (() => new Date()))().toISOString(),
      items: nextItems,
    }),
    items: nextItems,
  })
}

function createRuntimeCorpusManifest(input: {
  datasetVersion: string
  generatedAt: string
  items: readonly CorpusContentItem[]
}): CorpusManifest {
  const coverageByKey = new Map<
    string,
    {
      sourceKind: CorpusContentItem['work']['source']['sourceKind']
      workKind: CorpusContentItem['work']['kind']
      itemCount: number
    }
  >()

  for (const item of input.items) {
    const key = `${item.work.source.sourceKind}:${item.work.kind}`
    const current = coverageByKey.get(key)

    coverageByKey.set(key, {
      sourceKind: item.work.source.sourceKind,
      workKind: item.work.kind,
      itemCount: (current?.itemCount ?? 0) + 1,
    })
  }

  return {
    schemaVersion: 1,
    datasetVersion: input.datasetVersion,
    generatedAt: input.generatedAt,
    totalItemCount: input.items.length,
    coverage: [...coverageByKey.values()],
  }
}

async function tryRead<TValue>(
  read: () => Promise<readonly TValue[]>,
): Promise<readonly TValue[]> {
  try {
    return await read()
  } catch {
    return []
  }
}

async function tryReadNullable<TValue>(
  read: () => Promise<TValue | null>,
): Promise<TValue | null> {
  try {
    return await read()
  } catch {
    return null
  }
}


function hasSearchResults(results: readonly CorpusSearchResult[]): boolean {
  return results.length > 0
}

function hasSourceSummaries(sources: readonly CorpusSourceSummary[]): boolean {
  return sources.length > 0
}

function hasValue<TValue extends CorpusContentItem | CorpusWork | CorpusPassage>(
  value: TValue | null,
): value is TValue {
  return value !== null
}
