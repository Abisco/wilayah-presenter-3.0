import type { ContentItem } from '@wilayah/domain'

import type { PresentNowOptions } from './output-look-resolution'
import { applyPresenterHotkeyAction } from './presenter-hotkeys'
import type { PresenterDisplayHotkeyAction } from './presenter-hotkeys'
import {
  applyContentSnapshots,
  presentContent,
  selectContent,
} from './presenter-content-snapshots'
import type { ResolvePresenterContent } from './presenter-content-snapshots'
import {
  carryLive,
  isLiveUnchanged,
  isSelectionLive,
  isSelectionOnAir,
  present,
  removeEntryKeepingLive,
  select,
  step,
  toggleBlank,
  unblank,
} from './presenter-live'
import type { PresenterLiveReference, PresenterStepDirection } from './presenter-live'
import { selectSourceBrowseContent } from './presenter-state'
import type {
  PresenterMode,
  PresenterSessionState,
  PresenterSourceNavigation,
} from './presenter-state'

/**
 * Every operator action that moves the selection or what is on air. Only `present-content`,
 * `present-selection`, `step` and its hydrated landing, and `remove-entry` for the on-air
 * row can change what the hall sees. The rest move the selection and leave the output alone.
 */
export type PresenterSessionAction =
  | { type: 'set-mode'; mode: PresenterMode }
  | { type: 'select-content'; content: ContentItem }
  | { type: 'present-content'; content: ContentItem; options?: PresentNowOptions }
  | { type: 'present-selection' }
  | { type: 'select-entry'; index: number }
  | { type: 'remove-entry'; entryId: string }
  | {
      type: 'step'
      direction: PresenterStepDirection
      navigation: PresenterSourceNavigation
    }
  | {
      type: 'step-to-hydrated-source'
      fromContentId: string
      contentId: string
      blankedAtRequest: boolean
      /** What was on air when the step was requested; null when nothing was. */
      liveAtRequest: PresenterLiveReference | null
    }
  | { type: 'display-hotkey'; action: PresenterDisplayHotkeyAction }
  | { type: 'toggle-blank' }

/** The one place the hook turns an action into the next state, testable without a browser. */
export function applyPresenterSessionAction(
  current: PresenterSessionState,
  action: PresenterSessionAction,
  resolveContent: ResolvePresenterContent,
): PresenterSessionState {
  const withSnapshots = (next: PresenterSessionState) =>
    next === current ? current : applyContentSnapshots(next, current, resolveContent)

  switch (action.type) {
    case 'set-mode':
      return withSnapshots(select(current, { kind: 'mode', mode: action.mode }))
    case 'select-content':
      return selectContent(current, action.content)
    case 'present-content':
      return presentContent(current, action.content, action.options)
    case 'present-selection':
      return presentSelection(current, withSnapshots)
    case 'select-entry':
      return withSnapshots(select(current, { kind: 'queue', index: action.index }))
    case 'remove-entry':
      return withSnapshots(removeEntryKeepingLive(current, action.entryId))
    case 'step':
      return withSnapshots(step(current, action.direction, action.navigation))
    case 'step-to-hydrated-source':
      return current.mode === 'source-browse' &&
        current.browseContentId === action.fromContentId
        ? withSnapshots(landHydratedStep(current, action))
        : current
    case 'toggle-blank':
      return toggleBlank(current)
    case 'display-hotkey':
      return withSnapshots(applyPresenterHotkeyAction(current, action.action))
  }
}

/** Present on a selection that is already live only unblanks, keeping a present-now look. */
function presentSelection(
  current: PresenterSessionState,
  withSnapshots: (next: PresenterSessionState) => PresenterSessionState,
): PresenterSessionState {
  if (isSelectionOnAir(current)) {
    return current
  }

  return isSelectionLive(current) ? unblank(current) : withSnapshots(present(current))
}

/** Carries live only if the item on air is still the one at request time; unblanks unless blanked meanwhile. */
function landHydratedStep(
  current: PresenterSessionState,
  action: Extract<PresenterSessionAction, { type: 'step-to-hydrated-source' }>,
): PresenterSessionState {
  const selected = selectSourceBrowseContent(current, action.contentId)

  if (!isLiveUnchanged(current, action.liveAtRequest)) {
    return selected
  }

  const carried = carryLive(selected)

  return carried.live
    ? { ...carried, blanked: !action.blankedAtRequest && current.blanked }
    : carried
}
