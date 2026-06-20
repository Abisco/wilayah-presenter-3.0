import { quranFixtureVerses, quranVerseToContentItem } from '@wilayah/data'
import type { ContentItem } from '@wilayah/domain'

export interface PresenterSearchResult {
  item: ContentItem
  matchedFields: readonly ('title' | 'segment' | 'source' | 'tag')[]
}

export const phaseOneContentItems: readonly ContentItem[] = quranFixtureVerses.map(
  (verse) =>
    quranVerseToContentItem(verse, {
      now: '2026-06-20T00:00:00.000Z',
    }),
)

const phaseOneContentById = new Map(phaseOneContentItems.map((item) => [item.id, item]))

export function getPhaseOneContentItem(contentId: string): ContentItem | null {
  return phaseOneContentById.get(contentId) ?? null
}

export function searchPhaseOneContent(term: string): readonly PresenterSearchResult[] {
  const normalizedTerm = normalizePresenterSearchTerm(term)

  if (!normalizedTerm) {
    return []
  }

  return phaseOneContentItems
    .map((item) => ({
      item,
      matchedFields: getMatchedFields(item, normalizedTerm),
    }))
    .filter((result) => result.matchedFields.length > 0)
}

export function getContentSummary(item: ContentItem): string {
  return (
    item.segments.find((segment) => segment.role === 'translation')?.text ??
    item.segments[0]?.text ??
    ''
  )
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
