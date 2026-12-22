import { isReligiousContent } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import {
  createLiveContentSnapshot,
  createSelectionContentSnapshot,
  hasRunningTimer,
} from './manual-timer-live-content'
import { hasPresentationEdit } from './presentation-edit'
import { present, select } from './presenter-live'
import { getActiveQueueEntry, withoutActiveContentSnapshot } from './presenter-state'
import type { PresenterLivePointer, PresenterSessionState } from './presenter-state'
import type { PresentNowOptions } from './output-look-resolution'

export type ResolvePresenterContent = (
  contentId: string,
  snapshot?: ContentItem,
) => ContentItem | null

function isSourceBrowsableContent(content: ContentItem): boolean {
  return isReligiousContent(content.kind)
}

function withSelectionSnapshot(
  state: PresenterSessionState,
  content: ContentItem | undefined,
  currentState?: PresenterSessionState,
): PresenterSessionState {
  const stateWithoutSnapshot = withoutActiveContentSnapshot(state)
  const held =
    currentState?.selectedContentId === state.selectedContentId &&
    currentState.activeContentSnapshot?.id === state.selectedContentId
      ? currentState.activeContentSnapshot
      : undefined

  if (content && isSourceBrowsableContent(content)) {
    return held
      ? { ...stateWithoutSnapshot, activeContentSnapshot: held }
      : stateWithoutSnapshot
  }

  if (!content) {
    return stateWithoutSnapshot
  }

  if (held) {
    return { ...stateWithoutSnapshot, activeContentSnapshot: held }
  }

  return {
    ...stateWithoutSnapshot,
    activeContentSnapshot: createSelectionContentSnapshot(content),
  }
}

/**
 * The live item's own copy of content the library cannot rebuild. A timer starts here,
 * when its content goes on air, and never when it is only selected. A timer already
 * running for the same item keeps running, unless the operator presented it again on purpose.
 */
function getLiveSnapshot(input: {
  currentState: PresenterSessionState
  live: PresenterLivePointer
  now: Date
  resolveContent: ResolvePresenterContent
  restartTimer: boolean
  selected: PresenterSessionState
}): ContentItem | undefined {
  const { currentState, live, now, resolveContent, restartTimer, selected } = input
  const previous =
    currentState.live?.contentId === live.contentId
      ? currentState.live.contentSnapshot
      : undefined
  const running =
    !restartTimer && previous?.id === live.contentId && hasRunningTimer(previous)
      ? previous
      : undefined
  const own =
    live.contentSnapshot?.id === live.contentId ? live.contentSnapshot : undefined
  const selection =
    live.contentId === selected.selectedContentId
      ? selected.activeContentSnapshot
      : undefined
  const held =
    running ??
    own ??
    selection ??
    (previous?.id === live.contentId ? previous : undefined)
  const source = held ?? resolveContent(live.contentId, previous)

  // Religious text on air is the library's unless the operator edited it; the edit is the copy.
  if (!source || (isSourceBrowsableContent(source) && !held)) {
    return undefined
  }

  return createLiveContentSnapshot(
    restartTimer ? createSelectionContentSnapshot(source) : source,
    { now },
  )
}

function withLiveContentSnapshot(
  live: PresenterLivePointer,
  contentSnapshot: ContentItem | undefined,
): PresenterLivePointer {
  const next = { ...live }
  delete next.contentSnapshot

  return contentSnapshot ? { ...next, contentSnapshot } : next
}

/**
 * Settles the live item's snapshot after the selection or live changed. When the live
 * item is also the selection they share one snapshot, so the preview shows the same
 * running timer the hall does.
 */
function settleLiveSnapshot(
  selected: PresenterSessionState,
  currentState: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
  options: { now: Date; restartTimer: boolean },
): PresenterSessionState {
  const live = selected.live

  if (!live) {
    return selected
  }

  const snapshot = getLiveSnapshot({
    currentState,
    live,
    resolveContent,
    selected,
    ...options,
  })
  const settled = { ...selected, live: withLiveContentSnapshot(live, snapshot) }

  return snapshot && live.contentId === selected.selectedContentId
    ? { ...settled, activeContentSnapshot: snapshot }
    : settled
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
  now: Date = new Date(),
): PresenterSessionState {
  const queueSnapshot = getActiveQueueEntry(nextState)?.contentSnapshot
  const content =
    queueSnapshot?.id === nextState.selectedContentId
      ? queueSnapshot
      : resolveContent(nextState.selectedContentId, currentState.activeContentSnapshot)
  const selected = withSelectionSnapshot(nextState, content ?? undefined, currentState)

  return settleLiveSnapshot(selected, currentState, resolveContent, {
    now,
    restartTimer: false,
  })
}

/** Moves the selection onto content the operator chose; nothing goes on air. */
export function selectContent(
  state: PresenterSessionState,
  content: ContentItem,
  now: Date = new Date(),
): PresenterSessionState {
  const selected = select(state, {
    kind: isSourceBrowsableContent(content) ? 'source' : 'temporary',
    contentId: content.id,
  })

  return settleLiveSnapshot(
    withSelectionSnapshot(
      selected,
      content,
      isSourceBrowsableContent(content) ? state : undefined,
    ),
    state,
    (contentId, snapshot) => (contentId === content.id ? content : (snapshot ?? null)),
    { now, restartTimer: false },
  )
}

/** Drops the session's held copy of one item, so its next appearance is the library text. */
function withoutHeldCopy(
  state: PresenterSessionState,
  contentId: string,
): PresenterSessionState {
  const live = state.live

  return {
    ...(state.activeContentSnapshot?.id === contentId
      ? withoutActiveContentSnapshot(state)
      : state),
    live: live?.contentId === contentId ? withLiveContentSnapshot(live, undefined) : live,
  }
}

/** Select and present in one step. Religious text from a library card drops any held edit. */
export function presentContent(
  state: PresenterSessionState,
  content: ContentItem,
  options: PresentNowOptions = {},
  now: Date = new Date(),
): PresenterSessionState {
  const fromLibrary = isSourceBrowsableContent(content) && !hasPresentationEdit(content)
  const base = fromLibrary ? withoutHeldCopy(state, content.id) : state
  const selected = selectContent(base, content, now)
  const presented = present(
    selected,
    isSourceBrowsableContent(content) ? {} : { outputLook: options.outputLookOverride },
  )

  return settleLiveSnapshot(presented, base, () => content, {
    now,
    restartTimer: true,
  })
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

  // Religious text holds only an operator edit, on the selection or live item, never a row.
  if (isSourceBrowsableContent(content)) {
    if (!hasPresentationEdit(content)) {
      return withoutHeldCopy(state, content.id)
    }

    const liveCopy = createLiveContentSnapshot(content)

    return {
      ...state,
      ...(isSelected
        ? {
            activeContentSnapshot: isLive
              ? liveCopy
              : createSelectionContentSnapshot(content),
          }
        : {}),
      live:
        isLive && state.live ? { ...state.live, contentSnapshot: liveCopy } : state.live,
    }
  }

  const liveSnapshot = createLiveContentSnapshot(content)
  const selectionSnapshot = createSelectionContentSnapshot(content)
  const queue = state.queue.map((entry, index) =>
    entry.contentId === content.id &&
    ((state.mode === 'playlist' && index === state.activeIndex) ||
      entry.id === state.live?.queueEntryId)
      ? { ...entry, contentSnapshot: selectionSnapshot }
      : entry,
  )

  return {
    ...state,
    queue,
    ...(isSelected
      ? { activeContentSnapshot: isLive ? liveSnapshot : selectionSnapshot }
      : {}),
    live:
      isLive && state.live
        ? { ...state.live, contentSnapshot: liveSnapshot }
        : state.live,
  }
}
