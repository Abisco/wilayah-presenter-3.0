export type LibraryEditorTarget =
  | { kind: 'text' }
  | { kind: 'set'; deckId: string | null }

/** `opened` keeps every editor the operator has used mounted, so closing one never drops a draft. */
export interface LibraryEditorState {
  active: LibraryEditorTarget | null
  opened: readonly LibraryEditorTarget[]
}

export const closedLibraryEditors: LibraryEditorState = { active: null, opened: [] }

export function getLibraryEditorKey(target: LibraryEditorTarget): string {
  return target.kind === 'text' ? 'text' : `set:${target.deckId ?? 'new'}`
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

/** The header buttons: a second press on the editor that is showing closes it. */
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
  if (target.kind === 'text') {
    return 'Custom text'
  }

  return target.deckId
    ? `Edit set: ${deckTitle ?? 'Recitation set'}`
    : 'New recitation set'
}
