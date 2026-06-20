import {
  createQuranFullDataSet,
  quranFixtureVerses,
  quranVerseToContentItem,
} from '@wilayah/data'
import type { ContentItem } from '@wilayah/domain'

export interface PresenterSearchResult {
  item: ContentItem
  matchedFields: readonly ('title' | 'segment' | 'source' | 'tag')[]
}

export interface PhaseOneContentResponse {
  ok: boolean
  status: number
  json(): Promise<unknown>
}

export type PhaseOneContentFetcher = (url: string) => Promise<PhaseOneContentResponse>

const phaseOneSearchLimit = 25

export const phaseOneContentDataUrl = '/data/quran-full-data.json'

export const phaseOneFallbackContentItems: readonly ContentItem[] =
  quranFixtureVerses.map((verse) =>
    quranVerseToContentItem(verse, {
      now: '2026-06-20T00:00:00.000Z',
    }),
  )

export const phaseOneContentItems = phaseOneFallbackContentItems

let cachedContentItemsPromise: Promise<readonly ContentItem[]> | null = null

export function createPhaseOneContentItemsFromQuranData(
  input: unknown,
): readonly ContentItem[] {
  return createQuranFullDataSet(input).verses.map((verse) =>
    quranVerseToContentItem(verse, {
      now: '2026-06-20T00:00:00.000Z',
    }),
  )
}

export function loadPhaseOneContentItems(
  fetcher: PhaseOneContentFetcher = getDefaultPhaseOneContentFetcher(),
): Promise<readonly ContentItem[]> {
  cachedContentItemsPromise ??= fetcher(phaseOneContentDataUrl).then(async (response) => {
    if (!response.ok) {
      throw new Error(`Unable to load Quran data: ${response.status}`)
    }

    return createPhaseOneContentItemsFromQuranData(await response.json())
  })

  return cachedContentItemsPromise
}

function getDefaultPhaseOneContentFetcher(): PhaseOneContentFetcher {
  if (typeof window === 'undefined') {
    throw new Error('A fetcher is required outside the browser')
  }

  return window.fetch.bind(window)
}

export function resetPhaseOneContentItemsCache(): void {
  cachedContentItemsPromise = null
}

export function getPhaseOneContentItem(
  contentId: string,
  contentItems: readonly ContentItem[] = phaseOneFallbackContentItems,
): ContentItem | null {
  return createContentMap(contentItems).get(contentId) ?? null
}

export function searchPhaseOneContent(
  term: string,
  contentItems: readonly ContentItem[] = phaseOneFallbackContentItems,
): readonly PresenterSearchResult[] {
  const normalizedTerm = normalizePresenterSearchTerm(term)

  if (!normalizedTerm) {
    return []
  }

  return contentItems
    .map((item) => ({
      item,
      matchedFields: getMatchedFields(item, normalizedTerm),
    }))
    .filter((result) => result.matchedFields.length > 0)
    .slice(0, phaseOneSearchLimit)
}

export function getContentSummary(item: ContentItem): string {
  return (
    item.segments.find((segment) => segment.role === 'translation')?.text ??
    item.segments[0]?.text ??
    ''
  )
}

function createContentMap(
  contentItems: readonly ContentItem[],
): ReadonlyMap<string, ContentItem> {
  return new Map(contentItems.map((item) => [item.id, item]))
}

function getMatchedFields(
  item: ContentItem,
  normalizedTerm: string,
): PresenterSearchResult['matchedFields'] {
  const fields: Array<PresenterSearchResult['matchedFields'][number]> = []

  if (
    normalizePresenterSearchTerm(
      `${item.title} ${item.id.replace('quran:', '')}`,
    ).includes(normalizedTerm)
  ) {
    fields.push('title')
  }

  if (
    item.segments.some((segment) =>
      normalizePresenterSearchTerm(segment.text).includes(normalizedTerm),
    )
  ) {
    fields.push('segment')
  }

  if (normalizePresenterSearchTerm(item.source.label).includes(normalizedTerm)) {
    fields.push('source')
  }

  if (
    item.tags.some((tag) =>
      normalizePresenterSearchTerm(tag.label).includes(normalizedTerm),
    )
  ) {
    fields.push('tag')
  }

  return fields
}

function normalizePresenterSearchTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
}
