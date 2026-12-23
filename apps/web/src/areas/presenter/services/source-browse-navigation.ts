import type { ContentItem } from '@wilayah/domain'

import {
  getNextQuranBrowseContentId,
  getPreviousQuranBrowseContentId,
} from './quran-navigation'
import type { PhaseOneQuranLibrary } from './phase-one-content'
import { getSequentialContentIdAt } from './sequential-content-id'
import {
  parseQuranVerseContentId,
  parseVirtualBismillahContentId,
} from './phase-one-content'

export interface SourceBrowseContentLibrary {
  items: readonly ContentItem[]
  quran: PhaseOneQuranLibrary
}

export function getNextSourceBrowseContentId(
  currentContentId: string,
  library: SourceBrowseContentLibrary,
): string {
  if (isQuranBrowseContentId(currentContentId)) {
    return getNextQuranBrowseContentId(currentContentId, library.quran)
  }

  return getAdjacentSourceContentId(currentContentId, library.items, 1)
}

export function getPreviousSourceBrowseContentId(
  currentContentId: string,
  library: SourceBrowseContentLibrary,
): string {
  if (isQuranBrowseContentId(currentContentId)) {
    return getPreviousQuranBrowseContentId(currentContentId, library.quran)
  }

  return getAdjacentSourceContentId(currentContentId, library.items, -1)
}

export function getSequentialSourceBrowseContentId(
  currentContentId: string,
  offset: 1 | -1,
): string | null {
  return getSequentialContentIdAt(currentContentId, offset)
}

function getAdjacentSourceContentId(
  currentContentId: string,
  items: readonly ContentItem[],
  offset: 1 | -1,
): string {
  const currentItem = items.find((item) => item.id === currentContentId)

  if (!currentItem?.sequence) {
    return currentContentId
  }

  // The same item can be in the list twice (the library and the fetched cache); a twin must
  // never read as the neighbour, which made Next look like the end of the source.
  const sequenceItems = [
    ...new Map(
      items
        .filter((item) => item.sequence?.id === currentItem.sequence?.id)
        .map((item) => [item.id, item]),
    ).values(),
  ].sort(compareSourceSequenceItems)
  const currentIndex = sequenceItems.findIndex((item) => item.id === currentContentId)

  if (currentIndex === -1) {
    return currentContentId
  }

  const adjacentItem = sequenceItems[currentIndex + offset]

  if (!adjacentItem || !isImmediateSourceSequenceNeighbor(currentItem, adjacentItem)) {
    return currentContentId
  }

  return adjacentItem.id
}

function isQuranBrowseContentId(contentId: string): boolean {
  return Boolean(
    parseQuranVerseContentId(contentId) || parseVirtualBismillahContentId(contentId),
  )
}

function compareSourceSequenceItems(left: ContentItem, right: ContentItem): number {
  const leftIndex = readSourceSequenceIndex(left)
  const rightIndex = readSourceSequenceIndex(right)

  if (leftIndex !== null && rightIndex !== null && leftIndex !== rightIndex) {
    return leftIndex - rightIndex
  }

  return (left.sequence?.sortKey ?? '').localeCompare(right.sequence?.sortKey ?? '')
}

function isImmediateSourceSequenceNeighbor(
  currentItem: ContentItem,
  adjacentItem: ContentItem,
): boolean {
  const currentIndex = readSourceSequenceIndex(currentItem)
  const adjacentIndex = readSourceSequenceIndex(adjacentItem)

  if (currentIndex === null || adjacentIndex === null) {
    return true
  }

  return Math.abs(adjacentIndex - currentIndex) === 1
}

function readSourceSequenceIndex(item: ContentItem): number | null {
  const value = item.sequence?.sortKey

  if (!value || !/^\d+$/.test(value)) {
    return null
  }

  const index = Number(value)

  return Number.isSafeInteger(index) ? index : null
}
