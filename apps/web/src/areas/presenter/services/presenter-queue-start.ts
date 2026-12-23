import { applyContentSnapshots } from './presenter-content-snapshots'
import type { ResolvePresenterContent } from './presenter-content-snapshots'
import {
  isSelectionLive,
  isSelectionOnAir,
  present,
  select,
  unblank,
} from './presenter-live'
import type { PresenterLiveGuard } from './presenter-live-guard'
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

export type StartBlock = 'empty' | 'running' | 'loading' | 'failed' | 'blocked'

export const startBlockReasons: Record<StartBlock, string> = {
  empty:
    'The Queue is empty. Add search results here when tonight needs a prepared order; Start then runs it from the first row.',
  running:
    'The Queue is already running. Pick a row and press Present, or use Next and Previous.',
  loading: 'Loading the first slide. Start is ready once it has loaded.',
  failed:
    'The first slide could not be loaded. Remove row 1 to continue, or check the connection and wait.',
  blocked:
    'Row 1 is a set the output cannot load, so it would show "No live content selected". Remove row 1 to continue.',
}

// Why Start would do nothing. Running: it would send the hall back to row one. Loading:
// an unresolved first row would put a background-only hall on air.
// Where the full reasons do not fit, beside Start in the stage bar.
export const startBlockShortReasons: Record<StartBlock, string> = {
  empty: 'Queue is empty',
  running: 'Queue is running',
  loading: 'Loading row 1',
  failed: 'Row 1 failed to load',
  blocked: 'Row 1 cannot go on air',
}

export function getStartBlock(
  state: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
  guard?: PresenterLiveGuard,
): StartBlock | null {
  const first = state.queue[0]

  if (!first) {
    return 'empty'
  }

  const liveRow = state.live?.queueEntryId

  if (state.mode === 'playlist' && liveRow && state.queue.some((e) => e.id === liveRow)) {
    return 'running'
  }

  const firstContent = first.contentSnapshot ?? resolveContent(first.contentId, undefined)

  if (!firstContent) {
    return 'loading'
  }

  return guard?.(firstContent) ? 'blocked' : null
}

// Start = click row one + Enter; a held edit stays only if it belongs to that selection.
export function startQueue(
  current: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
  guard?: PresenterLiveGuard,
): PresenterSessionState {
  if (getStartBlock(current, resolveContent, guard)) {
    return current
  }

  const selected = applyContentSnapshots(
    select(current, { kind: 'queue', index: 0 }),
    current,
    resolveContent,
  )

  return presentSelection(selected, resolveContent)
}
