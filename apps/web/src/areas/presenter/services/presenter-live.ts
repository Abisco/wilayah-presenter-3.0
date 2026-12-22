import type { OutputLookKind } from '@wilayah/domain'

import { resolveOnAirOutputLook } from './output-look-resolution'

import {
  createLivePointerFromSelection,
  goToNextPresenterItem,
  goToPreviousPresenterItem,
  removeQueueEntry,
  selectQueueIndex,
  selectSourceBrowseContent,
  selectTemporaryContent,
} from './presenter-state'
import type {
  PresenterLivePointer,
  PresenterSessionState,
  PresenterSourceNavigation,
} from './presenter-state'

export type PresenterSelectTarget =
  | { kind: 'source'; contentId: string }
  | { kind: 'temporary'; contentId: string }
  | { kind: 'queue'; index: number }

export type PresenterStepDirection = 'next' | 'previous'

/** Which item was on air, as far as a step waiting on a fetch needs to recognise it. */
export interface PresenterLiveReference {
  contentId: string
  queueEntryId?: string | undefined
}

export function getLiveReference(
  state: PresenterSessionState,
): PresenterLiveReference | null {
  const live = state.live

  return live ? { contentId: live.contentId, queueEntryId: live.queueEntryId } : null
}

export function isLiveUnchanged(
  state: PresenterSessionState,
  reference: PresenterLiveReference | null,
): boolean {
  const current = getLiveReference(state)

  return (
    current !== null &&
    reference !== null &&
    current.contentId === reference.contentId &&
    current.queueEntryId === reference.queueEntryId
  )
}

/** Moves the selection only. The live pointer, and so the output, never changes. */
export function select(
  state: PresenterSessionState,
  target: PresenterSelectTarget,
): PresenterSessionState {
  switch (target.kind) {
    case 'source':
      return selectSourceBrowseContent(state, target.contentId)
    case 'temporary':
      return selectTemporaryContent(state, target.contentId)
    case 'queue':
      return selectQueueIndex(state, target.index)
  }
}

export function present(
  state: PresenterSessionState,
  options: { outputLook?: OutputLookKind | undefined } = {},
): PresenterSessionState {
  return {
    ...state,
    live: createLivePointerFromSelection(state, options),
    blanked: false,
  }
}

/** Whether the hall already shows exactly what Present would put on air. */
export function isSelectionOnAir(state: PresenterSessionState): boolean {
  return !state.blanked && isSelectionLive(state)
}

/** Whether the selection is the live item, whether or not the hall is blanked. */
export function isSelectionLive(state: PresenterSessionState): boolean {
  const live = state.live

  if (!live) {
    return false
  }

  const pointer = createLivePointerFromSelection(state)

  return (
    live.contentId === pointer.contentId && live.queueEntryId === pointer.queueEntryId
  )
}

/** The output goes to its background with no text. Live stays, so unblank brings it back. */
export function blank(state: PresenterSessionState): PresenterSessionState {
  return state.blanked ? state : { ...state, blanked: true }
}

export function unblank(state: PresenterSessionState): PresenterSessionState {
  return state.blanked ? { ...state, blanked: false } : state
}

export function toggleBlank(state: PresenterSessionState): PresenterSessionState {
  return state.blanked ? unblank(state) : blank(state)
}

/**
 * Moves the selection one slide and, if something is on air, carries live with it
 * and unblanks. A step that goes nowhere changes nothing: re-presenting would put an
 * unpresented selection on air, or unblank a hall the operator blanked.
 */
export function step(
  state: PresenterSessionState,
  direction: PresenterStepDirection,
  navigation: PresenterSourceNavigation,
): PresenterSessionState {
  const moved =
    direction === 'next'
      ? goToNextPresenterItem(state, navigation)
      : goToPreviousPresenterItem(state, navigation)

  if (hasSameSelection(state, moved)) {
    return state
  }

  return carryLive(moved)
}

function hasSameSelection(a: PresenterSessionState, b: PresenterSessionState): boolean {
  return (
    a.mode === b.mode &&
    a.selectedContentId === b.selectedContentId &&
    a.browseContentId === b.browseContentId &&
    a.activeIndex === b.activeIndex
  )
}

/**
 * Removes a queue row without blanking or swapping the hall. Live keeps the removed
 * content, detached from the row, even if it was also the selection; only the selection moves.
 */
export function removeEntryKeepingLive(
  state: PresenterSessionState,
  entryId: string,
): PresenterSessionState {
  if (!state.queue.some((entry) => entry.id === entryId)) {
    return state
  }

  const live = state.live
  const removed = anchorEmptiedQueueAtLive(state, removeQueueEntry(state, entryId), live)

  if (!live || live.queueEntryId !== entryId) {
    return { ...removed, live }
  }

  // The row's own look goes with it unless the live pointer takes it over.
  const rowLook = resolveOnAirOutputLook(state)
  const detached: PresenterLivePointer = { ...live, mode: 'source-browse' }
  delete detached.queueEntryId
  delete detached.outputLook

  if (rowLook.source === 'playlist-entry') {
    detached.outputLook = rowLook.look
  }

  return { ...removed, live: detached }
}

// Emptying the Queue hands the arrows to the Library. Anchoring that Library at the
// on-air slide, not at an older pick, keeps Next and Previous relative to what the hall shows.
function anchorEmptiedQueueAtLive(
  before: PresenterSessionState,
  after: PresenterSessionState,
  live: PresenterLivePointer | null,
): PresenterSessionState {
  if (!live || before.mode !== 'playlist' || after.queue.length > 0) {
    return after
  }

  return { ...after, selectedContentId: live.contentId, browseContentId: live.contentId }
}

export function carryLive(state: PresenterSessionState): PresenterSessionState {
  return state.live ? present(state) : state
}

/** The session as the live item sees it, for readers that must follow what is on air. */
export function getLivePresenterView(
  state: PresenterSessionState,
): PresenterSessionState {
  const live = state.live

  if (!live) {
    return state
  }

  return {
    ...state,
    mode: live.mode,
    selectedContentId: live.contentId,
    activeIndex: findLiveQueueIndex(state, live),
  }
}

function findLiveQueueIndex(
  state: PresenterSessionState,
  live: PresenterLivePointer,
): number {
  const index = live.queueEntryId
    ? state.queue.findIndex((entry) => entry.id === live.queueEntryId)
    : -1

  return index === -1 ? state.activeIndex : index
}
