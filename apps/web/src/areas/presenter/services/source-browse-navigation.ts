import type { ContentItem } from '@wilayah/domain'

import { getNextQuranBrowseContentId, getPreviousQuranBrowseContentId } from './quran-navigation'
import type { PhaseOneQuranLibrary } from './phase-one-content'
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

function getAdjacentSourceContentId(
  currentContentId: string,
  items: readonly ContentItem[],
  offset: 1 | -1,
): string {
  const currentItem = items.find((item) => item.id === currentContentId)

  if (!currentItem?.sequence) {
    return currentContentId
  }

  const sequenceItems = items
    .filter((item) => item.sequence?.id === currentItem.sequence?.id)
    .sort((left, right) =>
      (left.sequence?.sortKey ?? '').localeCompare(right.sequence?.sortKey ?? ''),
    )
  const currentIndex = sequenceItems.findIndex((item) => item.id === currentContentId)

  if (currentIndex === -1) {
    return currentContentId
  }

  return sequenceItems[currentIndex + offset]?.id ?? currentContentId
}

function isQuranBrowseContentId(contentId: string): boolean {
  return Boolean(
    parseQuranVerseContentId(contentId) || parseVirtualBismillahContentId(contentId),
  )
}
