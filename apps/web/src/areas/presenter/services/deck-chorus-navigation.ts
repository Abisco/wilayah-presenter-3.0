import type { ContentItem } from '@wilayah/domain'

export function getDeckChorusTarget(
  activeContent: ContentItem | null,
  items: readonly ContentItem[],
): ContentItem | null {
  if (!activeContent?.sequence || !isCreatedSetContent(activeContent)) {
    return null
  }

  if (isDeckChorusContent(activeContent)) {
    return null
  }

  const activeSequenceId = activeContent.sequence.id
  const activeContentId = activeContent.id
  const sequenceItems = items
    .filter((item) => item.sequence?.id === activeSequenceId && isCreatedSetContent(item))
    .sort((left, right) =>
      (left.sequence?.sortKey ?? '').localeCompare(right.sequence?.sortKey ?? ''),
    )
  const activeIndex = sequenceItems.findIndex((item) => item.id === activeContentId)

  if (activeIndex === -1) {
    return null
  }

  return (
    sequenceItems.slice(activeIndex + 1).find(isDeckChorusContent) ??
    sequenceItems.find(isDeckChorusContent) ??
    null
  )
}

export function isDeckChorusContent(item: ContentItem | null): boolean {
  if (!item || !isCreatedSetContent(item)) {
    return false
  }

  const hasChorus = item.segments.some((segment) => segment.role === 'chorus')
  const hasPrimary = item.segments.some((segment) => segment.role === 'primary')

  return hasChorus && !hasPrimary
}

function isCreatedSetContent(item: ContentItem): boolean {
  return (
    item.kind === 'noha' ||
    item.kind === 'matam' ||
    item.kind === 'marshiya' ||
    item.kind === 'qasida'
  )
}
