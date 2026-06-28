import type { CorpusContentItem } from '@wilayah/domain'

import type {
  CorpusCacheRepository,
  CorpusCacheSnapshot,
} from '../corpus/corpus-cache-repository'
import type { CorpusManifest } from '../corpus/corpus-manifest'
import { createInMemoryCorpusRepository } from '../corpus/corpus-search'

export interface IndexedDbCorpusCacheOptions {
  databaseName?: string
  indexedDB?: IndexedDbFactoryLike
}

export type IndexedDbCorpusCacheSetupResult =
  | {
      ok: true
      repository: CorpusCacheRepository
    }
  | {
      ok: false
      reason: 'unsupported'
    }

export interface IndexedDbFactoryLike {
  open(name: string, version: number): IndexedDbOpenRequestLike
}

interface IndexedDbOpenRequestLike extends IndexedDbRequestLike<IndexedDbDatabaseLike> {
  onupgradeneeded: ((event: unknown) => void) | null
}

interface IndexedDbRequestLike<TResult> {
  error: unknown
  result: TResult
  onerror: ((event: unknown) => void) | null
  onsuccess: ((event: unknown) => void) | null
}

interface IndexedDbDatabaseLike {
  objectStoreNames: {
    contains(name: string): boolean
  }
  close?: () => void
  createObjectStore(name: string, options?: { keyPath?: string }): void
  transaction(
    storeNames: string | readonly string[],
    mode?: 'readonly' | 'readwrite',
  ): IndexedDbTransactionLike
}

interface IndexedDbTransactionLike {
  objectStore(name: string): IndexedDbObjectStoreLike
}

interface IndexedDbObjectStoreLike {
  clear(): IndexedDbRequestLike<undefined>
  get(key: string): IndexedDbRequestLike<unknown>
  getAll(): IndexedDbRequestLike<unknown[]>
  put(value: unknown, key?: string): IndexedDbRequestLike<unknown>
}

const defaultCorpusCacheDatabaseName = 'wilayah-presenter:v3:corpus-cache'
const corpusCacheDatabaseVersion = 1
const manifestStoreName = 'manifest'
const itemStoreName = 'items'
const currentManifestKey = 'current'

export function createBrowserIndexedDbCorpusCacheRepository(
  options: IndexedDbCorpusCacheOptions = {},
): IndexedDbCorpusCacheSetupResult {
  const factory = options.indexedDB ?? readBrowserIndexedDbFactory()

  if (!factory) {
    return { ok: false, reason: 'unsupported' }
  }

  return {
    ok: true,
    repository: createIndexedDbCorpusCacheRepository({
      ...options,
      indexedDB: factory,
    }),
  }
}

export function createIndexedDbCorpusCacheRepository(
  options: Required<Pick<IndexedDbCorpusCacheOptions, 'indexedDB'>> &
    Omit<IndexedDbCorpusCacheOptions, 'indexedDB'>,
): CorpusCacheRepository {
  const databaseName = options.databaseName ?? defaultCorpusCacheDatabaseName
  const listItems = () => readCachedItems(options.indexedDB, databaseName)

  return {
    async getManifest() {
      return withStore(
        options.indexedDB,
        databaseName,
        manifestStoreName,
        'readonly',
        async (store) => {
          const value = await requestToPromise(store.get(currentManifestKey))

          return value ? (value as CorpusManifest) : null
        },
      )
    },

    listItems,

    async saveSnapshot(snapshot: CorpusCacheSnapshot) {
      const database = await openCorpusCacheDatabase(options.indexedDB, databaseName)

      try {
        const transaction = database.transaction(
          [manifestStoreName, itemStoreName],
          'readwrite',
        )
        const manifestStore = transaction.objectStore(manifestStoreName)
        const itemStore = transaction.objectStore(itemStoreName)

        await requestToPromise(itemStore.clear())
        await requestToPromise(manifestStore.put(snapshot.manifest, currentManifestKey))

        for (const item of snapshot.items) {
          await requestToPromise(itemStore.put(item))
        }
      } finally {
        database.close?.()
      }
    },

    async clear() {
      const database = await openCorpusCacheDatabase(options.indexedDB, databaseName)

      try {
        const transaction = database.transaction(
          [manifestStoreName, itemStoreName],
          'readwrite',
        )

        await requestToPromise(transaction.objectStore(manifestStoreName).clear())
        await requestToPromise(transaction.objectStore(itemStoreName).clear())
      } finally {
        database.close?.()
      }
    },

    async search(query, access) {
      const items = await listItems()

      return createInMemoryCorpusRepository({ items }).search(query, access)
    },

    async getItem(id, access) {
      const database = await openCorpusCacheDatabase(options.indexedDB, databaseName)

      try {
        const transaction = database.transaction(itemStoreName, 'readonly')
        const value = await requestToPromise(
          transaction.objectStore(itemStoreName).get(id),
        )
        const item = value ? readCorpusContentItem(value) : null

        if (!item) {
          return null
        }

        return createInMemoryCorpusRepository({ items: [item] }).getItem(id, access)
      } finally {
        database.close?.()
      }
    },

    async getWork(id, access) {
      const items = await listItems()

      return createInMemoryCorpusRepository({ items }).getWork(id, access)
    },

    async getPassage(id, access) {
      const items = await listItems()

      return createInMemoryCorpusRepository({ items }).getPassage(id, access)
    },

    async listSources(access) {
      const items = await listItems()

      return createInMemoryCorpusRepository({ items }).listSources(access)
    },
  }
}

function readCachedItems(
  factory: IndexedDbFactoryLike,
  databaseName: string,
): Promise<readonly CorpusContentItem[]> {
  return withStore(factory, databaseName, itemStoreName, 'readonly', async (store) =>
    (await requestToPromise(store.getAll())).map(readCorpusContentItem),
  )
}

async function withStore<TValue>(
  factory: IndexedDbFactoryLike,
  databaseName: string,
  storeName: string,
  mode: 'readonly' | 'readwrite',
  read: (store: IndexedDbObjectStoreLike) => Promise<TValue>,
): Promise<TValue> {
  const database = await openCorpusCacheDatabase(factory, databaseName)

  try {
    return await read(database.transaction(storeName, mode).objectStore(storeName))
  } finally {
    database.close?.()
  }
}

function openCorpusCacheDatabase(
  factory: IndexedDbFactoryLike,
  databaseName: string,
): Promise<IndexedDbDatabaseLike> {
  const request = factory.open(databaseName, corpusCacheDatabaseVersion)

  request.onupgradeneeded = () => {
    const database = request.result

    if (!database.objectStoreNames.contains(manifestStoreName)) {
      database.createObjectStore(manifestStoreName)
    }

    if (!database.objectStoreNames.contains(itemStoreName)) {
      database.createObjectStore(itemStoreName, { keyPath: 'id' })
    }
  }

  return requestToPromise(request)
}

function requestToPromise<TResult>(
  request: IndexedDbRequestLike<TResult>,
): Promise<TResult> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () =>
      reject(
        request.error instanceof Error
          ? request.error
          : new Error('IndexedDB request failed.'),
      )
  })
}

function readCorpusContentItem(value: unknown): CorpusContentItem {
  return value as CorpusContentItem
}

function readBrowserIndexedDbFactory(): IndexedDbFactoryLike | null {
  const browserGlobal = globalThis as unknown as {
    indexedDB?: IndexedDbFactoryLike
  }

  return browserGlobal.indexedDB ?? null
}
