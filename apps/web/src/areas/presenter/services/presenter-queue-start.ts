import { applyContentSnapshots } from './presenter-content-snapshots'
import type { ResolvePresenterContent } from './presenter-content-snapshots'
import {
  isSelectionLive,
  isSelectionOnAir,
  present,
  select,
  unblank,
} from './presenter-live'
import type { PresenterSessionState } from './presenter-state'

// A selection that is already live only unblanks: rebuilding it would drop the look a
// present-now item went on air with.
export function presentSelection(
  current: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
): PresenterSessionState {
  if (isSelectionOnAir(current)) {
    return current
  }

  return isSelectionLive(current)
    ? unblank(current)
    : applyContentSnapshots(present(current), current, resolveContent)
}

export type StartBlock = 'empty' | 'running' | 'loading' | 'failed'

export const startBlockReasons: Record<StartBlock, string> = {
  empty:
    'The Queue is empty. Add search results here when tonight needs a prepared order; Start then runs it from the first row.',
  running:
    'The Queue is already running. Pick a row and press Present, or use Next and Previous.',
  loading: 'Loading the first slide. Start is ready once it has loaded.',
  failed:
    'The first slide could not be loaded. Remove row 1 to continue, or check the connection and wait.',
}

// Why Start would do nothing. Running: it would send the hall back to row one. Loading:
// an unresolved first row would put a background-only hall on air.
// Where the full reasons do not fit, beside Start in the stage bar.
export const startBlockShortReasons: Record<StartBlock, string> = {
  empty: 'Queue is empty',
  running: 'Queue is running',
  loading: 'Loading row 1',
  failed: 'Row 1 failed to load',
}

export function getStartBlock(
  state: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
): StartBlock | null {
  const first = state.queue[0]

  if (!first) {
    return 'empty'
  }

  const liveRow = state.live?.queueEntryId

  if (state.mode === 'playlist' && liveRow && state.queue.some((e) => e.id === liveRow)) {
    return 'running'
  }

  return first.contentSnapshot || resolveContent(first.contentId, undefined)
    ? null
    : 'loading'
}

// Start = click row one + Enter; a held edit stays only if it belongs to that selection.
export function startQueue(
  current: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
): PresenterSessionState {
  if (getStartBlock(current, resolveContent)) {
    return current
  }

  const selected = applyContentSnapshots(
    select(current, { kind: 'queue', index: 0 }),
    current,
    resolveContent,
  )

  return presentSelection(selected, resolveContent)
}
