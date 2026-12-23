import { createLivePointerFromSelection } from './presenter-state'
import type { PresenterSessionState } from './presenter-state'

// When the hall already shows the selected slide but through a different list entry, "Not
// on air" would be false. Null when the selection really is something else.
export function getSelectionElsewhereNote(state: PresenterSessionState): string | null {
  const { live } = state

  if (!live || state.blanked) {
    return null
  }

  const pointer = createLivePointerFromSelection(state)

  if (
    live.contentId !== pointer.contentId ||
    live.queueEntryId === pointer.queueEntryId
  ) {
    return null
  }

  const from = live.queueEntryId ? 'a Queue row' : 'the Library'
  const here = pointer.queueEntryId ? 'this row' : 'the Library'

  return `Already on air from ${from}. Enter presents it from ${here}.`
}
