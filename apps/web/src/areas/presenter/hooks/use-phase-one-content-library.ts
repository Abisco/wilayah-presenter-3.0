import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  createBackendPreferredCorpusRepository,
  createAlKafiKnowledgeChapterFixtures,
  createBrowserIndexedDbCorpusCacheRepository,
  createZiyaratAshuraFixtures,
} from '@wilayah/data/browser'
import type { ContentItem } from '@wilayah/domain'
import { guestCorpusAccess } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  createPhaseOneQuranLibraryFromItems,
  loadPhaseOneQuranLibrary,
  phaseOneFallbackQuranLibrary,
  resetPhaseOneContentItemsCache,
} from '../services/phase-one-content'
import type { PhaseOneQuranLibrary } from '../services/phase-one-content'
import { corpusItemToPresenterContentItem } from '../services/corpus-presenter-adapter'
import { searchPresenterContentLibrary } from '../services/presenter-content-search'
import {
  createPresenterCorpusLibrary,
  createReviewCorpusRepository,
  createReviewPresenterCorpusLibrary,
} from '../services/presenter-corpus-library'
import {
  createBrowserCloudCorpusRepository,
  createResilientPresenterCorpusLibrary,
} from '../services'
import {
  isCacheablePresenterContentItem,
  presenterContentCacheStorageKey,
  readPresenterContentCache,
  rememberPresenterContentCacheItems,
} from '../services/presenter-content-cache'
import type { PresenterSearchOptions } from '../services/presenter-search'
import type { PresenterSearchResult } from '../services/presenter-search'

export type PhaseOneContentLibraryStatus = 'loading' | 'ready' | 'error'

export interface PhaseOneContentLibrary {
  items: readonly ContentItem[]
  quran: PhaseOneQuranLibrary
  searchable: PhaseOneQuranLibrary
  getContentItem: (id: string) => Promise<ContentItem | null>
  searchContent: (
    term: string,
    options?: PresenterSearchOptions,
  ) => Promise<readonly PresenterSearchResult[]>
  status: PhaseOneContentLibraryStatus
  errorMessage: string | null
  /** Loads the Quran data again after a failure; the failed load is not cached. */
  reloadQuran: () => void
}

const reviewCorpusContentItems: readonly ContentItem[] = [
  ...createZiyaratAshuraFixtures(),
  ...createAlKafiKnowledgeChapterFixtures(),
].map((item) => corpusItemToPresenterContentItem(item))
const phaseSixCorpusCacheDatasetVersion = 'phase-6-runtime-cache-v1'
const phaseSixCorpusCacheMaxAgeMs = 7 * 24 * 60 * 60 * 1000
const phaseSixCorpusAccess = {
  ...guestCorpusAccess,
  includeDrafts: true,
}

export function usePhaseOneContentLibrary(): PhaseOneContentLibrary {
  const storage = useMemo(() => getBrowserStorage(), [])
  const [recentCorpusItems, setRecentCorpusItems] = useState<readonly ContentItem[]>(
    () => (storage ? readPresenterContentCache(storage) : []),
  )
  const [quranState, setQuranState] = useState<{
    quranLibrary: PhaseOneQuranLibrary
    status: PhaseOneContentLibraryStatus
    errorMessage: string | null
  }>({
    quranLibrary: phaseOneFallbackQuranLibrary,
    status: 'loading',
    errorMessage: null,
  })
  const [quranLoadAttempt, setQuranLoadAttempt] = useState(0)
  const reloadQuran = useCallback(() => {
    resetPhaseOneContentItemsCache()
    setQuranState((current) => ({ ...current, errorMessage: null, status: 'loading' }))
    setQuranLoadAttempt((attempt) => attempt + 1)
  }, [])
  const rememberCorpusItems = useCallback(
    (items: readonly ContentItem[]) => {
      const cacheableItems = items.filter(isCacheablePresenterContentItem)

      if (!storage || cacheableItems.length === 0) {
        return
      }

      const nextItems = rememberPresenterContentCacheItems(storage, cacheableItems)

      setRecentCorpusItems((currentItems) =>
        haveSameContentItems(currentItems, nextItems) ? currentItems : nextItems,
      )
    },
    [storage],
  )
  const library = useMemo(
    () =>
      createPhaseOneContentLibrary({
        quranLibrary: quranState.quranLibrary,
        recentCorpusItems,
        rememberCorpusItems,
      }),
    [quranState.quranLibrary, recentCorpusItems, rememberCorpusItems],
  )

  useEffect(() => {
    if (!storage || typeof window === 'undefined') {
      return
    }

    const contentStorage = storage

    function handleStorageChange(event: StorageEvent): void {
      if (event.key !== presenterContentCacheStorageKey) {
        return
      }

      setRecentCorpusItems(readPresenterContentCache(contentStorage))
    }

    window.addEventListener('storage', handleStorageChange)

    return () => window.removeEventListener('storage', handleStorageChange)
  }, [storage])

  useEffect(() => {
    let active = true

    loadPhaseOneQuranLibrary()
      .then((quranLibrary) => {
        if (!active) {
          return
        }

        setQuranState({
          quranLibrary,
          status: 'ready',
          errorMessage: null,
        })
      })
      .catch((error: unknown) => {
        if (!active) {
          return
        }

        setQuranState({
          quranLibrary: phaseOneFallbackQuranLibrary,
          status: 'error',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        })
      })

    return () => {
      active = false
    }
  }, [quranLoadAttempt])

  return useMemo(
    () => ({
      ...library,
      status: quranState.status,
      errorMessage: quranState.errorMessage,
      reloadQuran,
    }),
    [library, quranState.errorMessage, quranState.status, reloadQuran],
  )
}

interface CreatePhaseOneContentLibraryInput {
  quranLibrary: PhaseOneQuranLibrary
  recentCorpusItems: readonly ContentItem[]
  rememberCorpusItems: (items: readonly ContentItem[]) => void
}

function createPhaseOneContentLibrary({
  quranLibrary,
  recentCorpusItems,
  rememberCorpusItems,
}: CreatePhaseOneContentLibraryInput): Pick<
  PhaseOneContentLibrary,
  'items' | 'quran' | 'searchable' | 'getContentItem' | 'searchContent'
> {
  const items = mergeContentItemsById([
    ...quranLibrary.items,
    ...reviewCorpusContentItems,
    ...recentCorpusItems,
  ])
  const corpusSearchLibrary = createPhaseFiveTwoCorpusSearchLibrary()

  return {
    items,
    quran: quranLibrary,
    searchable: createPhaseOneQuranLibraryFromItems(items, quranLibrary.chapters),
    async getContentItem(id) {
      const localItem = items.find((item) => item.id === id)

      if (localItem) {
        return localItem
      }

      const item = await corpusSearchLibrary.getContentItem(id)

      if (item) {
        rememberCorpusItems([item])
      }

      return item
    },
    async searchContent(term, options) {
      const results = await searchPresenterContentLibrary(
        term,
        {
          quran: quranLibrary,
          corpus: corpusSearchLibrary,
        },
        options,
      )

      rememberCorpusItems(results.map((result) => result.item))

      return results
    },
  }
}

function mergeContentItemsById(items: readonly ContentItem[]): readonly ContentItem[] {
  const itemsById = new Map<string, ContentItem>()

  for (const item of items) {
    itemsById.set(item.id, item)
  }

  return [...itemsById.values()]
}

function haveSameContentItems(
  leftItems: readonly ContentItem[],
  rightItems: readonly ContentItem[],
): boolean {
  if (leftItems.length !== rightItems.length) {
    return false
  }

  return leftItems.every((leftItem, index) => {
    const rightItem = rightItems[index]

    return rightItem?.id === leftItem.id && rightItem.updatedAt === leftItem.updatedAt
  })
}

function createPhaseFiveTwoCorpusSearchLibrary() {
  const fallback = createReviewPresenterCorpusLibrary({
    includeQuran: false,
  })
  const setup = createBrowserCloudCorpusRepository(import.meta.env)

  if (!setup.ok) {
    return fallback
  }

  const cacheSetup = createBrowserIndexedDbCorpusCacheRepository()

  if (cacheSetup.ok) {
    return createPresenterCorpusLibrary({
      repository: createBackendPreferredCorpusRepository({
        backend: setup.repository,
        cache: cacheSetup.repository,
        staticFallback: createReviewCorpusRepository({ includeQuran: false }),
        datasetVersion: phaseSixCorpusCacheDatasetVersion,
        manifestOptions: {
          maxAgeMs: phaseSixCorpusCacheMaxAgeMs,
        },
      }),
      access: phaseSixCorpusAccess,
    })
  }

  return createResilientPresenterCorpusLibrary({
    primary: createPresenterCorpusLibrary({ repository: setup.repository }),
    fallback,
  })
}
