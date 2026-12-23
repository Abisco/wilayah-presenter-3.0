import type { CorpusSearchQuery } from '@wilayah/data/browser'
import type { ContentItem } from '@wilayah/domain'

import type { PhaseOneQuranLibrary } from './phase-one-content'
import { searchPhaseOneContent } from './phase-one-content'
import type { PresenterCorpusLibrary } from './presenter-corpus-library'
import { libraryTabs } from './library-tabs'
import type {
  PresenterSearchOptions,
  PresenterSearchProfile,
  PresenterSearchResult,
  PresenterSearchScope,
} from './presenter-search'

const presenterSearchLimit = 25

// Scopes with no Library tab. A tab's own profile, from the registry, takes precedence.
const builtInSearchProfiles: Partial<
  Record<PresenterSearchScope, PresenterSearchProfile>
> = {
  all: { corpusWorkKinds: 'all', kinds: null, searchLocal: true, searchQuran: true },
  created: { corpusWorkKinds: null, kinds: null, searchLocal: true, searchQuran: false },
  'dua-ziyarat': {
    corpusWorkKinds: ['dua', 'ziyarat'],
    kinds: null,
    searchLocal: false,
    searchQuran: false,
  },
}

function getSearchProfile(scope: PresenterSearchScope): PresenterSearchProfile {
  return (
    libraryTabs.find((tab) => tab.lookup.scope === scope)?.lookup.search ??
    builtInSearchProfiles[scope] ??
    builtInSearchProfiles.all!
  )
}
const presenterKindOrder: readonly ContentItem['kind'][] = [
  'quran_verse',
  'dua',
  'ziyarat',
  'hadith',
  'noha',
  'matam',
  'marshiya',
  'qasida',
  'announcement',
  'custom_text',
  'lecture_note',
  'saved_deck',
]
const presenterFieldWeights: Record<
  PresenterSearchResult['matchedFields'][number],
  number
> = {
  title: 600,
  source: 420,
  segment: 360,
  tag: 240,
}

export interface PresenterContentSearchLibrary {
  quran: PhaseOneQuranLibrary
  corpus: PresenterCorpusLibrary
  localItems?: readonly ContentItem[]
}

export async function searchPresenterContentLibrary(
  term: string,
  library: PresenterContentSearchLibrary,
  options: PresenterSearchOptions = {},
): Promise<readonly PresenterSearchResult[]> {
  const scope = options.scope ?? 'all'
  const profile = getSearchProfile(scope)
  const quranResults = profile.searchQuran
    ? searchPhaseOneContent(term, library.quran)
    : []
  const quranResultIds = new Set(quranResults.map((result) => result.item.id))
  const remainingLimit = Math.max(presenterSearchLimit - quranResults.length, 0)
  const corpusQuery = getCorpusSearchQuery(term, profile)
  const corpusResults =
    corpusQuery && remainingLimit > 0
      ? await library.corpus.searchContent(corpusQuery)
      : []
  const uniqueCorpusResults = corpusResults.filter(
    (result) => !quranResultIds.has(result.item.id),
  )
  const localResults = profile.searchLocal
    ? searchLocalPresenterContent(term, library.localItems ?? [])
    : []
  const allResults = dedupePresenterSearchResults([
    ...quranResults,
    ...uniqueCorpusResults,
    ...localResults,
  ])
  // A signed-in cloud corpus can carry Quran verses of its own, and a scope never lists a
  // kind that belongs to another tab.
  const scopedResults = allResults.filter((result) =>
    isKindInSearchScope(result.item.kind, scope),
  )

  return rankPresenterSearchResults(scopedResults).slice(0, presenterSearchLimit)
}

export function searchLocalPresenterContent(
  term: string,
  items: readonly ContentItem[],
): readonly PresenterSearchResult[] {
  const normalizedTerm = normalizePresenterSearchTerm(term)

  if (!normalizedTerm) {
    return []
  }

  return items
    .map((item) => ({
      item,
      matchedFields: getLocalMatchedFields(item, normalizedTerm),
    }))
    .filter((result): result is PresenterSearchResult => result.matchedFields.length > 0)
}

export function rankPresenterSearchResults(
  results: readonly PresenterSearchResult[],
): readonly PresenterSearchResult[] {
  return results
    .map((result, index) => ({ result, index }))
    .sort((leftEntry, rightEntry) => {
      const left = leftEntry.result
      const right = rightEntry.result
      const fieldScore = getPresenterFieldScore(right) - getPresenterFieldScore(left)

      if (fieldScore !== 0) {
        return fieldScore
      }

      const kindRank =
        getPresenterKindRank(left.item.kind) - getPresenterKindRank(right.item.kind)

      if (kindRank !== 0) {
        return kindRank
      }

      return leftEntry.index - rightEntry.index
    })
    .map((entry) => entry.result)
}

function getCorpusSearchQuery(
  term: string,
  profile: PresenterSearchProfile,
): CorpusSearchQuery | null {
  if (profile.corpusWorkKinds === null) {
    return null
  }

  return {
    term,
    limit: presenterSearchLimit,
    ...(profile.corpusWorkKinds === 'all' ? {} : { workKinds: profile.corpusWorkKinds }),
  }
}

export function shouldSearchLocal(scope: PresenterSearchScope): boolean {
  return getSearchProfile(scope).searchLocal
}

export function isKindInSearchScope(
  kind: ContentItem['kind'],
  scope: PresenterSearchScope,
): boolean {
  const { kinds } = getSearchProfile(scope)

  if (!kinds) {
    return true
  }

  return 'only' in kinds ? kinds.only.includes(kind) : !kinds.except.includes(kind)
}

function dedupePresenterSearchResults(
  results: readonly PresenterSearchResult[],
): readonly PresenterSearchResult[] {
  const seen = new Set<string>()
  const uniqueResults: PresenterSearchResult[] = []

  for (const result of results) {
    if (seen.has(result.item.id)) {
      continue
    }

    seen.add(result.item.id)
    uniqueResults.push(result)
  }

  return uniqueResults
}

function getLocalMatchedFields(
  item: ContentItem,
  normalizedTerm: string,
): PresenterSearchResult['matchedFields'] {
  const fields: Array<PresenterSearchResult['matchedFields'][number]> = []

  if (matches(item.title, normalizedTerm)) {
    fields.push('title')
  }

  if (item.segments.some((segment) => matches(segment.text, normalizedTerm))) {
    fields.push('segment')
  }

  if (
    matches(item.source.label, normalizedTerm) ||
    matches(item.source.referenceLabel, normalizedTerm) ||
    matches(item.source.workLabel, normalizedTerm) ||
    matches(item.source.sourceDetailLabel, normalizedTerm)
  ) {
    fields.push('source')
  }

  if (item.tags.some((tag) => matches(tag.label, normalizedTerm))) {
    fields.push('tag')
  }

  return fields
}

function matches(value: string | undefined, normalizedTerm: string): boolean {
  const normalizedValue = normalizePresenterSearchTerm(value ?? '')

  return (
    normalizedValue.includes(normalizedTerm) ||
    normalizedTerm.split(' ').every((token) => normalizedValue.includes(token))
  )
}

function normalizePresenterSearchTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
}

function getPresenterFieldScore(result: PresenterSearchResult): number {
  return Math.max(...result.matchedFields.map((field) => presenterFieldWeights[field]), 0)
}

function getPresenterKindRank(kind: ContentItem['kind']): number {
  const index = presenterKindOrder.indexOf(kind)

  return index === -1 ? Number.MAX_SAFE_INTEGER : index
}
