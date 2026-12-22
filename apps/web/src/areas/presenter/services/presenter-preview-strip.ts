import type { ContentItem } from '@wilayah/domain'

import { getPhaseOneContentItem } from './phase-one-content'
import {
  parseQuranVerseContentId,
  parseVirtualBismillahContentId,
} from './phase-one-content'
import {
  buildPresenterContentPreviewText,
  type PresenterContentPreviewText,
} from './presenter-preview-text'
import { getLivePresenterView } from './presenter-live'
import type { SourceBrowseContentLibrary } from './source-browse-navigation'
import {
  getNextSourceBrowseContentId,
  getPreviousSourceBrowseContentId,
} from './source-browse-navigation'
import type { PresenterQueueEntry, PresenterSessionState } from './presenter-state'

export type PresenterPreviewStripItem =
  | PresenterPreviewStripSourceItem
  | PresenterPreviewStripPlaylistItem

export interface PresenterPreviewStripSourceItem {
  type: 'source-browse'
  id: string
  contentId: string
  title: string
  sourceLabel: string
  summary: string
  previewText: PresenterContentPreviewText
  current: boolean
  content: ContentItem
}

export interface PresenterPreviewStripPlaylistItem {
  type: 'playlist'
  id: string
  contentId: string
  title: string
  sourceLabel: string
  summary: string
  previewText: PresenterContentPreviewText
  current: boolean
  queueIndex: number
  content?: ContentItem
}

export interface PresenterPreviewStrip {
  items: readonly PresenterPreviewStripItem[]
  hasEarlier: boolean
  hasLater: boolean
}

export interface BuildPresenterPreviewStripInput {
  state: PresenterSessionState
  contentLibrary: SourceBrowseContentLibrary
  beforeCount: number
  afterCount: number
}

export function buildPresenterPreviewStrip({
  afterCount,
  beforeCount,
  contentLibrary,
  state,
}: BuildPresenterPreviewStripInput): PresenterPreviewStrip {
  if (state.mode === 'playlist') {
    return buildPlaylistPreviewStrip({
      activeIndex: state.activeIndex,
      afterCount,
      beforeCount,
      contentLibrary,
      queue: state.queue,
    })
  }

  return buildSourceBrowsePreviewStrip({
    afterCount,
    beforeCount,
    contentId: state.selectedContentId,
    contentLibrary,
  })
}

/** The strip the follow room sees: it tracks what is on air, whatever is selected. */
export function buildFollowRoomPreviewStrip(
  input: BuildPresenterPreviewStripInput,
): PresenterPreviewStrip {
  return buildPresenterPreviewStrip({
    ...input,
    state: getLivePresenterView(input.state),
  })
}

function buildPlaylistPreviewStrip({
  activeIndex,
  afterCount,
  beforeCount,
  queue,
  contentLibrary,
}: {
  activeIndex: number
  afterCount: number
  beforeCount: number
  contentLibrary: SourceBrowseContentLibrary
  queue: readonly PresenterQueueEntry[]
}): PresenterPreviewStrip {
  if (!queue.length || activeIndex < 0) {
    return {
      hasEarlier: false,
      hasLater: false,
      items: [],
    }
  }

  const startIndex = Math.max(activeIndex - beforeCount, 0)
  const endIndex = Math.min(activeIndex + afterCount, queue.length - 1)

  return {
    hasEarlier: startIndex > 0,
    hasLater: endIndex < queue.length - 1,
    items: queue.slice(startIndex, endIndex + 1).map((entry, offset) =>
      createPlaylistStripItem({
        activeIndex,
        contentLibrary,
        entry,
        queueIndex: startIndex + offset,
      }),
    ),
  }
}

function buildSourceBrowsePreviewStrip({
  afterCount,
  beforeCount,
  contentId,
  contentLibrary,
}: {
  afterCount: number
  beforeCount: number
  contentId: string
  contentLibrary: SourceBrowseContentLibrary
}): PresenterPreviewStrip {
  const currentContent = getPreviewStripContent(contentId, contentLibrary)

  if (!currentContent) {
    return {
      hasEarlier: false,
      hasLater: false,
      items: [],
    }
  }

  const earlier = collectSourceBrowseItems({
    contentId,
    contentLibrary,
    direction: 'previous',
    limit: beforeCount,
  })
  const later = collectSourceBrowseItems({
    contentId,
    contentLibrary,
    direction: 'next',
    limit: afterCount,
  })

  return {
    hasEarlier: earlier.hasMore,
    hasLater: later.hasMore,
    items: [
      ...earlier.items.reverse(),
      createSourceStripItem(currentContent, true),
      ...later.items,
    ],
  }
}

function collectSourceBrowseItems({
  contentId,
  contentLibrary,
  direction,
  limit,
}: {
  contentId: string
  contentLibrary: SourceBrowseContentLibrary
  direction: 'previous' | 'next'
  limit: number
}): {
  hasMore: boolean
  items: PresenterPreviewStripSourceItem[]
} {
  const items: PresenterPreviewStripSourceItem[] = []
  const seenContentIds = new Set([contentId])
  let cursor = contentId

  for (let index = 0; index < limit; index += 1) {
    const adjacentContentId = getAdjacentSourceBrowseContentId({
      contentId: cursor,
      contentLibrary,
      direction,
    })

    if (adjacentContentId === cursor || seenContentIds.has(adjacentContentId)) {
      return {
        hasMore: false,
        items,
      }
    }

    const adjacentContent = getPreviewStripContent(adjacentContentId, contentLibrary)

    if (!adjacentContent) {
      return {
        hasMore: false,
        items,
      }
    }

    seenContentIds.add(adjacentContentId)
    items.push(createSourceStripItem(adjacentContent, false))
    cursor = adjacentContentId
  }

  const nextBoundaryId = getAdjacentSourceBrowseContentId({
    contentId: cursor,
    contentLibrary,
    direction,
  })

  return {
    hasMore: nextBoundaryId !== cursor && !seenContentIds.has(nextBoundaryId),
    items,
  }
}

function getAdjacentSourceBrowseContentId({
  contentId,
  contentLibrary,
  direction,
}: {
  contentId: string
  contentLibrary: SourceBrowseContentLibrary
  direction: 'previous' | 'next'
}): string {
  return direction === 'previous'
    ? getPreviousSourceBrowseContentId(contentId, contentLibrary)
    : getNextSourceBrowseContentId(contentId, contentLibrary)
}

function getPreviewStripContent(
  contentId: string,
  contentLibrary: SourceBrowseContentLibrary,
): ContentItem | null {
  return (
    getPhaseOneContentItem(contentId, contentLibrary.quran) ??
    contentLibrary.items.find((item) => item.id === contentId) ??
    null
  )
}

function createSourceStripItem(
  content: ContentItem,
  current: boolean,
): PresenterPreviewStripSourceItem {
  const previewText = buildPresenterContentPreviewText(content)

  return {
    content,
    contentId: content.id,
    current,
    id: `source:${content.id}`,
    previewText,
    sourceLabel: getPreviewStripSourceLabel(content),
    summary: previewText.summaryText,
    title: content.title,
    type: 'source-browse',
  }
}

function createPlaylistStripItem({
  activeIndex,
  contentLibrary,
  entry,
  queueIndex,
}: {
  activeIndex: number
  contentLibrary: SourceBrowseContentLibrary
  entry: PresenterQueueEntry
  queueIndex: number
}): PresenterPreviewStripPlaylistItem {
  const content =
    entry.contentSnapshot ?? getPreviewStripContent(entry.contentId, contentLibrary)
  const previewText = content
    ? buildPresenterContentPreviewText(content)
    : createFallbackPlaylistPreviewText(entry)

  return {
    ...(content ? { content } : {}),
    contentId: entry.contentId,
    current: queueIndex === activeIndex,
    id: `playlist:${entry.id}`,
    previewText,
    queueIndex,
    sourceLabel: entry.sourceLabel ?? entry.contentKind,
    summary: previewText.summaryText,
    title: entry.title,
    type: 'playlist',
  }
}

function getPreviewStripSourceLabel(content: ContentItem): string {
  const quranVerse = parseQuranVerseContentId(content.id)

  if (quranVerse) {
    return `Quran ${quranVerse.verseKey}`
  }

  const virtualBismillah = parseVirtualBismillahContentId(content.id)

  if (virtualBismillah) {
    return `Quran ${virtualBismillah.surahNumber}:Bismillah`
  }

  return content.source.label
}

function createFallbackPlaylistPreviewText(
  entry: PresenterQueueEntry,
): PresenterContentPreviewText {
  const sourceLabel = entry.sourceLabel ?? entry.contentKind

  return {
    hoverText: `${sourceLabel}: ${entry.title}`,
    originalDirection: 'ltr',
    originalLanguage: 'en',
    originalText: '',
    summaryText: sourceLabel,
    translationDirection: 'ltr',
    translationLanguage: 'en',
    translationText: '',
  }
}
