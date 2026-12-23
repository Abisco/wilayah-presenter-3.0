import type { ContentItem } from '@wilayah/domain'

import type { PresenterQueueEntry, PresenterSessionState } from './presenter-state'

// By position, not content id: the same verse twice in a row must still have a neighbour.
export function getQueueNeighbourEntry(
  state: PresenterSessionState,
  offset: 1 | -1,
): PresenterQueueEntry | null {
  if (state.mode !== 'playlist') {
    return null
  }

  return state.queue[state.activeIndex + offset] ?? null
}

export function getQueueNeighbourContent(
  state: PresenterSessionState,
  offset: 1 | -1,
  lookup: (contentId: string) => ContentItem | null,
): ContentItem | null {
  const entry = getQueueNeighbourEntry(state, offset)

  if (!entry) {
    return null
  }

  return entry.contentSnapshot ?? lookup(entry.contentId)
}
