import { describe, expect, it } from 'vitest'

import { createCorpusId, guestCorpusAccess } from '@wilayah/domain'
import type { CorpusContentItem } from '@wilayah/domain'

import {
  createBrowserIndexedDbCorpusCacheRepository,
  createIndexedDbCorpusCacheRepository,
} from './corpus-indexeddb-cache'
import type { IndexedDbFactoryLike } from './corpus-indexeddb-cache'
import type { CorpusManifest } from '../corpus/corpus-manifest'

describe('IndexedDB corpus cache repository', () => {
  it('returns unsupported when no IndexedDB factory is available', () => {
    expect(createBrowserIndexedDbCorpusCacheRepository()).toEqual({
      ok: false,
      reason: 'unsupported',
    })
  })

  it('stores, reads, searches, and clears corpus cache snapshots', async () => {
    const item = createCorpusItem()
    const repository = createIndexedDbCorpusCacheRepository({
      databaseName: 'test-corpus-cache',
      indexedDB: createFakeIndexedDbFactory(),
    })

    await repository.saveSnapshot({
      manifest,
      items: [item],
    })

    await expect(repository.getManifest()).resolves.toEqual(manifest)
    await expect(repository.listItems()).resolves.toEqual([item])
    await expect(repository.getItem(item.id, guestCorpusAccess)).resolves.toEqual(item)
    await expect(
      repository.search({ term: 'ashura' }, guestCorpusAccess),
    ).resolves.toEqual([
      {
        item,
        matchedFields: ['title', 'source_text', 'source'],
      },
    ])

    await repository.clear()

    await expect(repository.getManifest()).resolves.toBeNull()
    await expect(repository.listItems()).resolves.toEqual([])
  })
})

const manifest = {
  schemaVersion: 1,
  datasetVersion: 'phase-6-indexeddb-test',
  generatedAt: '2026-06-23T00:00:00.000Z',
  totalItemCount: 1,
  coverage: [
    {
      sourceKind: 'duas_org',
      workKind: 'ziyarat',
      itemCount: 1,
    },
  ],
} satisfies CorpusManifest

function createCorpusItem(): CorpusContentItem {
  const workId = createCorpusId('ziyarat', 'ashura', 'work')
  const passageId = createCorpusId('ziyarat', 'ashura', 'passage', '001')

  return {
    id: createCorpusId('ziyarat', 'ashura', 'item', '001'),
    work: {
      id: workId,
      kind: 'ziyarat',
      title: 'Ziyarat Ashura',
      source: {
        sourceKind: 'duas_org',
        name: 'Duas.org',
        citationLabel: 'Ziyarat Ashura',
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
      kind: 'ziyarat_line_group',
      referenceLabel: 'Instruction 1',
      sortKey: '001',
      lines: [
        {
          id: createCorpusId('ziyarat', 'ashura', 'line', '001'),
          role: 'source',
          text: 'Peace be upon Husayn in Ashura cache.',
          language: 'en',
          direction: 'ltr',
        },
      ],
      translations: [],
      tags: [],
    },
  }
}

function createFakeIndexedDbFactory(): IndexedDbFactoryLike {
  const databases = new Map<string, FakeDatabase>()

  return {
    open(name) {
      const request = new FakeOpenRequest()

      queueMicrotask(() => {
        const existing = databases.get(name)
        const database = existing ?? new FakeDatabase()

        databases.set(name, database)
        request.result = database

        if (!existing) {
          request.onupgradeneeded?.({})
        }

        request.onsuccess?.({})
      })

      return request
    },
  }
}

class FakeOpenRequest {
  error: unknown = null
  result!: FakeDatabase
  onerror: ((event: unknown) => void) | null = null
  onsuccess: ((event: unknown) => void) | null = null
  onupgradeneeded: ((event: unknown) => void) | null = null
}

class FakeRequest<TResult> {
  error: unknown = null
  result!: TResult
  onerror: ((event: unknown) => void) | null = null
  onsuccess: ((event: unknown) => void) | null = null

  constructor(action: () => TResult) {
    queueMicrotask(() => {
      try {
        this.result = action()
        this.onsuccess?.({})
      } catch (error) {
        this.error = error
        this.onerror?.({})
      }
    })
  }
}

class FakeDatabase {
  private readonly stores = new Map<string, Map<string, unknown>>()
  private readonly keyPaths = new Map<string, string>()

  readonly objectStoreNames = {
    contains: (name: string) => this.stores.has(name),
  }

  createObjectStore(name: string, options: { keyPath?: string } = {}): void {
    this.stores.set(name, new Map())

    if (options.keyPath) {
      this.keyPaths.set(name, options.keyPath)
    }
  }

  transaction(storeNames: string | readonly string[]): FakeTransaction {
    const names = Array.isArray(storeNames) ? storeNames : [storeNames]

    return new FakeTransaction(this.stores, this.keyPaths, names)
  }

  close(): void {
    return undefined
  }
}

class FakeTransaction {
  constructor(
    private readonly stores: Map<string, Map<string, unknown>>,
    private readonly keyPaths: Map<string, string>,
    private readonly storeNames: readonly string[],
  ) {}

  objectStore(name: string): FakeObjectStore {
    if (!this.storeNames.includes(name)) {
      throw new Error(`Store ${name} was not opened by this transaction.`)
    }

    const store = this.stores.get(name)

    if (!store) {
      throw new Error(`Store ${name} does not exist.`)
    }

    return new FakeObjectStore(store, this.keyPaths.get(name))
  }
}

class FakeObjectStore {
  constructor(
    private readonly values: Map<string, unknown>,
    private readonly keyPath: string | undefined,
  ) {}

  clear(): FakeRequest<undefined> {
    return new FakeRequest(() => {
      this.values.clear()
      return undefined
    })
  }

  get(key: string): FakeRequest<unknown> {
    return new FakeRequest(() => this.values.get(key))
  }

  getAll(): FakeRequest<unknown[]> {
    return new FakeRequest(() => [...this.values.values()])
  }

  put(value: unknown, key?: string): FakeRequest<unknown> {
    return new FakeRequest(() => {
      const nextKey = key ?? this.readObjectKey(value)

      this.values.set(nextKey, value)

      return nextKey
    })
  }

  private readObjectKey(value: unknown): string {
    if (!this.keyPath || !isRecord(value)) {
      throw new Error('Fake IndexedDB put requires a key or keyPath value.')
    }

    const key = value[this.keyPath]

    if (typeof key !== 'string') {
      throw new Error('Fake IndexedDB keyPath value must be a string.')
    }

    return key
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
