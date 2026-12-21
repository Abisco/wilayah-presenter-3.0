import type { OutputLookKind } from '@wilayah/domain'

import {
  createLivePointerFromSelection,
  goToNextPresenterItem,
  goToPreviousPresenterItem,
  selectQueueIndex,
  selectSourceBrowseContent,
  selectTemporaryContent,
  setPresenterMode,
} from './presenter-state'
import type {
  PresenterMode,
  PresenterSessionState,
  PresenterSourceNavigation,
} from './presenter-state'

export type PresenterSelectTarget =
  | { kind: 'source'; contentId: string }
  | { kind: 'temporary'; contentId: string }
  | { kind: 'queue'; index: number }
  | { kind: 'mode'; mode: PresenterMode }

export type PresenterStepDirection = 'next' | 'previous'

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
    case 'mode':
      return setPresenterMode(state, target.mode)
  }
}

/** Puts the current selection on air. */
export function present(
  state: PresenterSessionState,
  options: { outputLook?: OutputLookKind | undefined } = {},
): PresenterSessionState {
  return { ...state, live: createLivePointerFromSelection(state, options) }
}

/** Moves the selection one slide and carries live with it only if something is on air. */
export function step(
  state: PresenterSessionState,
  direction: PresenterStepDirection,
  navigation: PresenterSourceNavigation,
): PresenterSessionState {
  const moved =
    direction === 'next'
      ? goToNextPresenterItem(state, navigation)
      : goToPreviousPresenterItem(state, navigation)

  return carryLive(moved)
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
    activeIndex: live.queueEntryId
      ? state.queue.findIndex((entry) => entry.id === live.queueEntryId)
      : state.activeIndex,
  }
}
