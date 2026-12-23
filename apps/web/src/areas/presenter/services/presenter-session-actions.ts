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
  removeEntryKeepingLive,
  select,
  step,
  toggleBlank,
} from './presenter-live'
import type { PresenterLiveReference, PresenterStepDirection } from './presenter-live'
import { refuseBlockedLive } from './presenter-live-guard'
import type { PresenterLiveGuard } from './presenter-live-guard'
import { presentSelection, startQueue } from './presenter-queue-start'
import { selectSourceBrowseContent } from './presenter-state'
import type { PresenterSessionState, PresenterSourceNavigation } from './presenter-state'

/**
 * Every operator action that moves the selection or what is on air. Only `present-content`,
 * `present-selection`, `start-queue`, `step` and its hydrated landing, and `remove-entry`
 * for the on-air row can change what the hall sees. The rest move the selection and leave the output alone.
 */
export type PresenterSessionAction =
  | { type: 'select-content'; content: ContentItem }
  | { type: 'present-content'; content: ContentItem; options?: PresentNowOptions }
  | { type: 'present-selection' }
  | { type: 'start-queue' }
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

/**
 * The one place the hook turns an action into the next state, testable without a browser.
 * `guard` names content that must never go on air; no action can move live onto it.
 */
export function applyPresenterSessionAction(
  current: PresenterSessionState,
  action: PresenterSessionAction,
  resolveContent: ResolvePresenterContent,
  guard?: PresenterLiveGuard,
): PresenterSessionState {
  return refuseBlockedLive(
    current,
    applyUnguarded(current, action, resolveContent, guard),
    resolveContent,
    guard,
  )
}

function applyUnguarded(
  current: PresenterSessionState,
  action: PresenterSessionAction,
  resolveContent: ResolvePresenterContent,
  guard: PresenterLiveGuard | undefined,
): PresenterSessionState {
  const withSnapshots = (next: PresenterSessionState) =>
    next === current ? current : applyContentSnapshots(next, current, resolveContent)

  switch (action.type) {
    case 'select-content':
      return selectContent(current, action.content)
    case 'present-content':
      return presentContent(current, action.content, action.options)
    case 'present-selection':
      return presentSelection(current, resolveContent)
    case 'start-queue':
      return startQueue(current, resolveContent, guard)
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
