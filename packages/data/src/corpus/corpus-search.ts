import { canAccessCorpusWork } from '@wilayah/domain'
import type {
  CorpusAccessContext,
  CorpusContentItem,
  CorpusLine,
  CorpusWorkKind,
} from '@wilayah/domain'

import type {
  CorpusMatchedField,
  CorpusRepository,
  CorpusSearchQuery,
  CorpusSearchResult,
  CorpusSourceSummary,
} from './corpus-repository'

export interface CorpusSearchRankingPolicy {
  workKindOrder: readonly CorpusWorkKind[]
  matchedFieldWeights?: Partial<Record<CorpusMatchedField, number>>
}

export const defaultCorpusSearchRankingPolicy: CorpusSearchRankingPolicy = {
  workKindOrder: [
    'quran',
    'dua',
    'ziyarat',
    'hadith',
    'noha',
    'matam',
    'marshiya',
    'qasida',
    'announcement',
    'custom_text',
    'saved_deck',
  ],
  matchedFieldWeights: {
    reference: 700,
    title: 600,
    source_text: 420,
    translation: 380,
    transliteration: 320,
    tag: 260,
    source: 120,
  },
}

export interface CreateInMemoryCorpusRepositoryInput {
  items: readonly CorpusContentItem[]
  rankingPolicy?: CorpusSearchRankingPolicy
}

export function createInMemoryCorpusRepository(
  input: CreateInMemoryCorpusRepositoryInput,
): CorpusRepository {
  const rankingPolicy = input.rankingPolicy ?? defaultCorpusSearchRankingPolicy

  return {
    search(query, access) {
      const normalizedTerm = normalizeCorpusSearchText(query.term)

      if (!normalizedTerm) {
        return Promise.resolve([])
      }

      const results = input.items
        .filter((item) => canUseItemForQuery(item, query, access))
        .map((item) => ({
          item,
          matchedFields: getCorpusMatchedFields(item, normalizedTerm),
        }))
        .filter((result): result is CorpusSearchResult => result.matchedFields.length > 0)

      return Promise.resolve(
        rankCorpusSearchResults(results, rankingPolicy).slice(0, query.limit ?? 20),
      )
    },

    getItem(id, access) {
      const item = input.items.find((candidate) => candidate.id === id) ?? null

      if (!item || !canAccessCorpusWork(item.work, access)) {
        return Promise.resolve(null)
      }

      return Promise.resolve(item)
    },

    getWork(id, access) {
      const item = input.items.find((candidate) => candidate.work.id === id)

      if (!item || !canAccessCorpusWork(item.work, access)) {
        return Promise.resolve(null)
      }

      return Promise.resolve(item.work)
    },

    getPassage(id, access) {
      const item = input.items.find((candidate) => candidate.passage.id === id)

      if (!item || !canAccessCorpusWork(item.work, access)) {
        return Promise.resolve(null)
      }

      return Promise.resolve(item.passage)
    },

    listSources(access) {
      const sourcesById = new Map<string, CorpusSourceSummary>()

      for (const item of input.items) {
        if (!canAccessCorpusWork(item.work, access)) {
          continue
        }

        const sourceId = `${item.work.source.sourceKind}:${item.work.source.name}`
        sourcesById.set(sourceId, {
          id: sourceId,
          ...item.work.source,
        })
      }

      return Promise.resolve([...sourcesById.values()])
    },
  }
}

export interface CreateCompositeCorpusRepositoryInput {
  repositories: readonly CorpusRepository[]
  rankingPolicy?: CorpusSearchRankingPolicy
}

export function createCompositeCorpusRepository(
  input: CreateCompositeCorpusRepositoryInput,
): CorpusRepository {
  const rankingPolicy = input.rankingPolicy ?? defaultCorpusSearchRankingPolicy

  return {
    async search(query, access) {
      const results = (
        await Promise.all(
          input.repositories.map((repository) => repository.search(query, access)),
        )
      ).flat()

      return rankCorpusSearchResults(results, rankingPolicy).slice(0, query.limit ?? 20)
    },

    async getItem(id, access) {
      for (const repository of input.repositories) {
        const item = await repository.getItem(id, access)

        if (item) {
          return item
        }
      }

      return null
    },

    async getWork(id, access) {
      for (const repository of input.repositories) {
        const work = await repository.getWork(id, access)

        if (work) {
          return work
        }
      }

      return null
    },

    async getPassage(id, access) {
      for (const repository of input.repositories) {
        const passage = await repository.getPassage(id, access)

        if (passage) {
          return passage
        }
      }

      return null
    },

    async listSources(access) {
      const summaries = (
        await Promise.all(
          input.repositories.map((repository) => repository.listSources(access)),
        )
      ).flat()

      return [...new Map(summaries.map((summary) => [summary.id, summary])).values()]
    },
  }
}

export function rankCorpusSearchResults(
  results: readonly CorpusSearchResult[],
  rankingPolicy: CorpusSearchRankingPolicy = defaultCorpusSearchRankingPolicy,
): readonly CorpusSearchResult[] {
  return [...results].sort((left, right) => {
    const fieldScore =
      getCorpusFieldScore(right, rankingPolicy) - getCorpusFieldScore(left, rankingPolicy)

    if (fieldScore !== 0) {
      return fieldScore
    }

    const leftKindRank = getKindRank(left.item.work.kind, rankingPolicy)
    const rightKindRank = getKindRank(right.item.work.kind, rankingPolicy)

    if (leftKindRank !== rightKindRank) {
      return leftKindRank - rightKindRank
    }

    return left.item.passage.sortKey.localeCompare(right.item.passage.sortKey)
  })
}

function canUseItemForQuery(
  item: CorpusContentItem,
  query: CorpusSearchQuery,
  access: CorpusAccessContext,
): boolean {
  if (!canAccessCorpusWork(item.work, access)) {
    return false
  }

  if (query.sourceKinds && !query.sourceKinds.includes(item.work.source.sourceKind)) {
    return false
  }

  if (query.workKinds && !query.workKinds.includes(item.work.kind)) {
    return false
  }

  return true
}

function getCorpusMatchedFields(
  item: CorpusContentItem,
  normalizedTerm: string,
): readonly CorpusMatchedField[] {
  const fields: CorpusMatchedField[] = []

  if (
    matches(item.work.title, normalizedTerm) ||
    matches(item.work.subtitle, normalizedTerm)
  ) {
    fields.push('title')
  }

  if (matches(item.passage.referenceLabel, normalizedTerm)) {
    fields.push('reference')
  }

  if (item.passage.lines.some((line) => matchesLine(line, normalizedTerm))) {
    fields.push('source_text')
  }

  if (
    item.passage.translations.some((translation) =>
      translation.lines.some(
        (line) => line.role === 'translation' && matchesLine(line, normalizedTerm),
      ),
    )
  ) {
    fields.push('translation')
  }

  if (
    item.passage.translations.some((translation) =>
      translation.lines.some(
        (line) => line.role === 'transliteration' && matchesLine(line, normalizedTerm),
      ),
    )
  ) {
    fields.push('transliteration')
  }

  if (item.work.tags.some((tag) => matches(tag.label, normalizedTerm))) {
    fields.push('tag')
  }

  if (
    matches(item.work.source.name, normalizedTerm) ||
    matches(item.work.source.citationLabel, normalizedTerm)
  ) {
    fields.push('source')
  }

  return fields
}

function matchesLine(line: CorpusLine, normalizedTerm: string): boolean {
  return matches(line.text, normalizedTerm)
}

function matches(value: string | undefined, normalizedTerm: string): boolean {
  const normalizedValue = normalizeCorpusSearchText(value ?? '')

  return (
    normalizedValue.includes(normalizedTerm) ||
    normalizedTerm.split(' ').every((token) => normalizedValue.includes(token))
  )
}

export function normalizeCorpusSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىيی]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
}

function getCorpusFieldScore(
  result: CorpusSearchResult,
  rankingPolicy: CorpusSearchRankingPolicy,
): number {
  const weights =
    rankingPolicy.matchedFieldWeights ??
    defaultCorpusSearchRankingPolicy.matchedFieldWeights ??
    {}

  return Math.max(...result.matchedFields.map((field) => weights[field] ?? 0), 0)
}

function getKindRank(
  kind: CorpusWorkKind,
  rankingPolicy: CorpusSearchRankingPolicy,
): number {
  const index = rankingPolicy.workKindOrder.indexOf(kind)

  return index === -1 ? Number.MAX_SAFE_INTEGER : index
}
