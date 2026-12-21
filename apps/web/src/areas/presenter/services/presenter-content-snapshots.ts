import { isReligiousContent } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import { createLiveContentSnapshot } from './manual-timer-live-content'
import { present, select } from './presenter-live'
import { getActiveQueueEntry, withoutActiveContentSnapshot } from './presenter-state'
import type { PresenterLivePointer, PresenterSessionState } from './presenter-state'
import type { PresentNowOptions } from './output-look-resolution'

export type ResolvePresenterContent = (
  contentId: string,
  snapshot?: ContentItem,
) => ContentItem | null

export function isSourceBrowsableContent(content: ContentItem): boolean {
  return isReligiousContent(content.kind)
}

export function withActiveContentSnapshot(
  state: PresenterSessionState,
  content: ContentItem | undefined,
  currentState?: PresenterSessionState,
): PresenterSessionState {
  const stateWithoutSnapshot = withoutActiveContentSnapshot(state)

  if (!content || isSourceBrowsableContent(content)) {
    return stateWithoutSnapshot
  }

  if (
    currentState?.selectedContentId === state.selectedContentId &&
    currentState.activeContentSnapshot?.id === state.selectedContentId
  ) {
    return {
      ...stateWithoutSnapshot,
      activeContentSnapshot: currentState.activeContentSnapshot,
    }
  }

  return {
    ...stateWithoutSnapshot,
    activeContentSnapshot: createLiveContentSnapshot(content),
  }
}

/**
 * Gives the selection and the live item each their own snapshot of content the
 * library cannot rebuild. A live item that is not the selection keeps the
 * snapshot it already had, so browsing never restarts an on-air timer.
 */
export function applyContentSnapshots(
  nextState: PresenterSessionState,
  currentState: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
): PresenterSessionState {
  const queueSnapshot = getActiveQueueEntry(nextState)?.contentSnapshot
  const content =
    queueSnapshot?.id === nextState.selectedContentId
      ? queueSnapshot
      : resolveContent(nextState.selectedContentId, currentState.activeContentSnapshot)
  const selected = withActiveContentSnapshot(
    nextState,
    content ?? undefined,
    currentState,
  )
  const live = selected.live

  if (!live) {
    return selected
  }

  if (live.contentId === selected.selectedContentId) {
    return {
      ...selected,
      live: withLiveContentSnapshot(live, selected.activeContentSnapshot),
    }
  }

  const previousSnapshot =
    currentState.live?.contentId === live.contentId
      ? currentState.live.contentSnapshot
      : live.contentSnapshot
  const liveContent = resolveContent(live.contentId, previousSnapshot)
  const snapshot =
    !liveContent || isSourceBrowsableContent(liveContent)
      ? undefined
      : previousSnapshot?.id === live.contentId
        ? previousSnapshot
        : createLiveContentSnapshot(liveContent)

  return { ...selected, live: withLiveContentSnapshot(live, snapshot) }
}

function withLiveContentSnapshot(
  live: PresenterLivePointer,
  contentSnapshot: ContentItem | undefined,
): PresenterLivePointer {
  const next = { ...live }
  delete next.contentSnapshot

  return contentSnapshot ? { ...next, contentSnapshot } : next
}

/** Select and present in one step: what the operator's "present now" actions do. */
export function presentContent(
  state: PresenterSessionState,
  content: ContentItem,
  options: PresentNowOptions = {},
): PresenterSessionState {
  const sourceBrowsable = isSourceBrowsableContent(content)
  const presented = present(
    select(state, {
      kind: sourceBrowsable ? 'source' : 'temporary',
      contentId: content.id,
    }),
    sourceBrowsable ? {} : { outputLook: options.outputLookOverride },
  )

  const withSnapshot = withActiveContentSnapshot(presented, content)

  return presented.live
    ? {
        ...withSnapshot,
        live: withLiveContentSnapshot(presented.live, withSnapshot.activeContentSnapshot),
      }
    : withSnapshot
}

/** An edit to content updates every place that holds it: selection, live and queue. */
export function applyContentEdit(
  state: PresenterSessionState,
  content: ContentItem,
): PresenterSessionState {
  const isSelected = state.selectedContentId === content.id
  const isLive = state.live?.contentId === content.id

  if (!isSelected && !isLive) {
    return state
  }

  const contentSnapshot = createLiveContentSnapshot(content)
  const queue = state.queue.map((entry, index) =>
    entry.contentId === content.id &&
    ((state.mode === 'playlist' && index === state.activeIndex) ||
      entry.id === state.live?.queueEntryId)
      ? { ...entry, contentSnapshot }
      : entry,
  )

  return {
    ...state,
    queue,
    ...(isSelected ? { activeContentSnapshot: contentSnapshot } : {}),
    live: isLive && state.live ? { ...state.live, contentSnapshot } : state.live,
  }
}
