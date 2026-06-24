import type { CorpusSourceSummary } from '@wilayah/data/browser'

import type { PresenterCorpusLibrary } from './presenter-corpus-library'
import type { PresenterSearchResult } from './presenter-search'

export interface CreateResilientPresenterCorpusLibraryInput {
  primary: PresenterCorpusLibrary
  fallback: PresenterCorpusLibrary
  timeoutMs?: number
}

const defaultCloudCorpusTimeoutMs = 500

export function createResilientPresenterCorpusLibrary(
  input: CreateResilientPresenterCorpusLibraryInput,
): PresenterCorpusLibrary {
  const timeoutMs = input.timeoutMs ?? defaultCloudCorpusTimeoutMs

  return {
    async searchContent(query) {
      const [fallbackResults, primaryResults] = await Promise.all([
        input.fallback.searchContent(query),
        withFallback(input.primary.searchContent(query), [], timeoutMs),
      ])

      return mergePresenterSearchResults(primaryResults, fallbackResults)
    },

    async getContentItem(id) {
      const primaryItem = await withFallback(
        input.primary.getContentItem(id),
        null,
        timeoutMs,
      )

      if (primaryItem) {
        return primaryItem
      }

      return input.fallback.getContentItem(id)
    },

    async listSources() {
      const [fallbackSources, primarySources] = await Promise.all([
        input.fallback.listSources(),
        withFallback(input.primary.listSources(), [], timeoutMs),
      ])

      return mergeCorpusSources(primarySources, fallbackSources)
    },
  }
}

function mergePresenterSearchResults(
  primaryResults: readonly PresenterSearchResult[],
  fallbackResults: readonly PresenterSearchResult[],
): readonly PresenterSearchResult[] {
  const resultsById = new Map<string, PresenterSearchResult>()

  for (const result of [...primaryResults, ...fallbackResults]) {
    if (!resultsById.has(result.item.id)) {
      resultsById.set(result.item.id, result)
    }
  }

  return [...resultsById.values()]
}

function mergeCorpusSources(
  primarySources: readonly CorpusSourceSummary[],
  fallbackSources: readonly CorpusSourceSummary[],
): readonly CorpusSourceSummary[] {
  const sourcesById = new Map<string, CorpusSourceSummary>()

  for (const source of [...primarySources, ...fallbackSources]) {
    sourcesById.set(source.id, source)
  }

  return [...sourcesById.values()]
}

function withFallback<TValue>(
  promise: Promise<TValue>,
  fallback: TValue,
  timeoutMs: number,
): Promise<TValue> {
  return new Promise((resolve) => {
    const timeout = globalThis.setTimeout(() => {
      resolve(fallback)
    }, timeoutMs)

    promise.then(
      (value) => {
        globalThis.clearTimeout(timeout)
        resolve(value)
      },
      () => {
        globalThis.clearTimeout(timeout)
        resolve(fallback)
      },
    )
  })
}
