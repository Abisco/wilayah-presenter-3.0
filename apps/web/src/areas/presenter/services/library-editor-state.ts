/** A recitation set builder: a new set, or the set with this id opened for editing. */
export interface LibraryEditorTarget {
  deckId: string | null
}

/** `opened` keeps every editor the operator has used mounted, so closing one never drops a draft. */
export interface LibraryEditorState {
  active: LibraryEditorTarget | null
  opened: readonly LibraryEditorTarget[]
}

export const closedLibraryEditors: LibraryEditorState = { active: null, opened: [] }

export function getLibraryEditorKey(target: LibraryEditorTarget): string {
  return `set:${target.deckId ?? 'new'}`
}

export function openLibraryEditor(
  state: LibraryEditorState,
  target: LibraryEditorTarget,
): LibraryEditorState {
  const key = getLibraryEditorKey(target)

  return {
    active: target,
    opened: state.opened.some((entry) => getLibraryEditorKey(entry) === key)
      ? state.opened
      : [...state.opened, target],
  }
}

export function toggleLibraryEditor(
  state: LibraryEditorState,
  target: LibraryEditorTarget,
): LibraryEditorState {
  return state.active && getLibraryEditorKey(state.active) === getLibraryEditorKey(target)
    ? closeLibraryEditor(state)
    : openLibraryEditor(state, target)
}

export function closeLibraryEditor(state: LibraryEditorState): LibraryEditorState {
  return state.active ? { ...state, active: null } : state
}

export function getLibraryEditorTitle(
  target: LibraryEditorTarget,
  deckTitle: string | null,
): string {
  return target.deckId
    ? `Edit set: ${deckTitle ?? 'Recitation set'}`
    : 'New recitation set'
}

// A set only this browser holds cannot be saved in place, so Save is a copy in the cloud.
export const browserOnlySetNotice =
  "This set lives only in this browser, and the console cannot store edits to it here. Save a copy puts your edited text in your cloud library as a new set; this browser's set stays as it is."

export const browserOnlySaveLabel = 'Save copy to cloud'

/** What Save copy to cloud says when it cannot run: why edits are not stored here, then the cloud's own reason. */
export function getBrowserOnlySaveMessage(reason: string): string {
  return `This set lives only in this browser, so edits cannot be stored here. ${reason}`.trim()
}

/** Esc closes an editor unless a field, a menu or an IME composition already used the key. */
export function shouldCloseEditorOnKey(event: {
  defaultPrevented: boolean
  isComposing: boolean
  key: string
}): boolean {
  return event.key === 'Escape' && !event.defaultPrevented && !event.isComposing
}

export interface FocusCandidate {
  isConnected: boolean
  /** Zero rects means the element is not drawn, e.g. inside a hidden list. */
  getClientRects: () => { length: number }
}

export function pickFocusTarget<T extends FocusCandidate>(
  candidates: ReadonlyArray<T | null | undefined>,
): T | null {
  return (
    candidates.find(
      (candidate): candidate is T =>
        candidate != null &&
        candidate.isConnected &&
        candidate.getClientRects().length > 0,
    ) ?? null
  )
}

export type SearchResultIntent = 'add' | 'present'

/** What a search result's Present or Add does: a set the output cannot show is only selected. */
export function getSearchResultAction(
  blockReason: string | null,
  intent: SearchResultIntent,
): 'add' | 'present' | 'select' {
  return blockReason ? 'select' : intent
}
