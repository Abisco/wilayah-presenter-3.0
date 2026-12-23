import type { ContentItem, TextDirection, TextSegment } from '@wilayah/domain'

export interface PresenterContentPreviewText {
  originalText: string
  originalDirection: TextDirection
  originalLanguage: string
  translationText: string
  translationDirection: TextDirection
  translationLanguage: string
  summaryText: string
  hoverText: string
}

export function buildPresenterContentPreviewText(
  item: ContentItem,
): PresenterContentPreviewText {
  const originalSegments = getOriginalTextSegments(item)
  const translationSegments = item.segments.filter(
    (segment) => segment.role === 'translation',
  )
  const originalText = joinSegmentText(originalSegments)
  const translationText = joinSegmentText(translationSegments)
  const fallbackSegment =
    originalSegments[0] ?? translationSegments[0] ?? item.segments[0]
  const summaryText = translationText || originalText || item.title

  return {
    hoverText: buildPreviewHoverText({
      item,
      originalSegments,
      originalText,
      translationSegments,
      translationText,
    }),
    originalDirection: fallbackSegment?.direction ?? 'ltr',
    originalLanguage: fallbackSegment?.language ?? 'en',
    originalText,
    summaryText,
    translationDirection: translationSegments[0]?.direction ?? 'ltr',
    translationLanguage: translationSegments[0]?.language ?? 'en',
    translationText,
  }
}

function getOriginalTextSegments(item: ContentItem): readonly TextSegment[] {
  const candidates = item.segments.filter(
    (segment) =>
      segment.role !== 'translation' &&
      segment.role !== 'transliteration' &&
      segment.role !== 'metadata',
  )
  const rtlSegments = candidates.filter(
    (segment) => segment.direction === 'rtl' || segment.language === 'ar',
  )

  if (rtlSegments.length) {
    return rtlSegments
  }

  const primarySegments = candidates.filter((segment) => segment.role === 'primary')

  return primarySegments.length ? primarySegments : candidates
}

function buildPreviewHoverText({
  item,
  originalSegments,
  originalText,
  translationSegments,
  translationText,
}: {
  item: ContentItem
  originalSegments: readonly TextSegment[]
  originalText: string
  translationSegments: readonly TextSegment[]
  translationText: string
}): string {
  const lines = [`${item.source.label}: ${item.title}`]

  if (originalText) {
    lines.push(`${getOriginalTextLabel(originalSegments)}: ${originalText}`)
  }

  if (translationText && translationText !== originalText) {
    lines.push(`${getTranslationTextLabel(translationSegments)}: ${translationText}`)
  }

  return lines.join('\n')
}

function getOriginalTextLabel(segments: readonly TextSegment[]): string {
  return segments.some(
    (segment) => segment.direction === 'rtl' || segment.language === 'ar',
  )
    ? 'Arabic'
    : 'Original'
}

function getTranslationTextLabel(segments: readonly TextSegment[]): string {
  return segments.every((segment) => segment.language === 'en')
    ? 'English'
    : 'Translation'
}

function joinSegmentText(segments: readonly TextSegment[]): string {
  return segments
    .map((segment) => segment.text.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
}

export function getShortContentTitle(item: ContentItem): string {
  return item.title.length > 28 ? `${item.title.slice(0, 25)}...` : item.title
}

/**
 * Splits the reference off a title, so only the name is ever shortened: a trailing verse
 * reference such as "2:255", or the numbered part of a sequence title such as "Hadith 5" in
 * "Al-Kafi - Hadith 5, Book 2, Chapter 1" (the rest stays in the hover text and the label).
 */
export function splitTitleReference(title: string): {
  name: string
  reference: string | null
} {
  const match = /^(.*\S)\s+(\d+:\d+(?:[-–]\d+)?)$/.exec(title)

  if (match) {
    return { name: match[1]!, reference: match[2]! }
  }

  const numbered = /^(.*\S)\s+-\s+([A-Za-z]+\s+\d+)(?:,\s.*)?$/.exec(title)

  return numbered
    ? { name: numbered[1]!, reference: numbered[2]! }
    : { name: title, reference: null }
}

export function isRtlPreviewText(direction: TextDirection): boolean {
  return direction === 'rtl'
}
