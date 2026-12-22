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

// An empty Queue must change nothing: selecting a row that does not exist would move the
// selection back to the Library position.
export function startQueue(
  current: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
): PresenterSessionState {
  if (current.queue.length === 0) {
    return current
  }

  const selected = applyContentSnapshots(
    select(current, { kind: 'queue', index: 0 }),
    current,
    resolveContent,
  )

  return presentSelection(selected, resolveContent)
}
