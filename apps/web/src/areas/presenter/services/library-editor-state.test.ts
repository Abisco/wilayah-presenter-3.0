import { describe, expect, it } from 'vitest'

import {
  closeLibraryEditor,
  closedLibraryEditors,
  getLibraryEditorKey,
  getLibraryEditorTitle,
  openLibraryEditor,
  toggleLibraryEditor,
} from './library-editor-state'

const text = { kind: 'text' } as const
const newSet = { kind: 'set', deckId: null } as const
const editSet = { kind: 'set', deckId: 'deck:a' } as const

describe('library editors', () => {
  it('opens one editor at a time and keeps each one mounted once used', () => {
    const withText = openLibraryEditor(closedLibraryEditors, text)
    const withSet = openLibraryEditor(withText, newSet)

    expect(withSet.active).toEqual(newSet)
    expect(withSet.opened.map(getLibraryEditorKey)).toEqual(['text', 'set:new'])
  })

  it('closing hides the editor and keeps its draft mounted', () => {
    const open = openLibraryEditor(closedLibraryEditors, text)
    const closed = closeLibraryEditor(open)

    expect(closed.active).toBeNull()
    expect(closed.opened).toEqual([text])
    expect(closeLibraryEditor(closed)).toBe(closed)
  })

  it('reopening an editor does not mount a second copy', () => {
    const state = openLibraryEditor(
      closeLibraryEditor(openLibraryEditor(closedLibraryEditors, editSet)),
      editSet,
    )

    expect(state.opened).toHaveLength(1)
    expect(state.active).toEqual(editSet)
  })

  it('gives each set its own editor, so editing one never replaces another draft', () => {
    const state = openLibraryEditor(
      openLibraryEditor(openLibraryEditor(closedLibraryEditors, newSet), editSet),
      { kind: 'set', deckId: 'deck:b' },
    )

    expect(state.opened.map(getLibraryEditorKey)).toEqual([
      'set:new',
      'set:deck:a',
      'set:deck:b',
    ])
  })

  it('toggles from the header: a second press closes the showing editor, another opens', () => {
    const open = toggleLibraryEditor(closedLibraryEditors, text)

    expect(open.active).toEqual(text)
    expect(toggleLibraryEditor(open, text).active).toBeNull()
    expect(toggleLibraryEditor(open, newSet).active).toEqual(newSet)
  })

  it('titles each editor for what it does', () => {
    expect(getLibraryEditorTitle(text, null)).toBe('Custom text')
    expect(getLibraryEditorTitle(newSet, null)).toBe('New recitation set')
    expect(getLibraryEditorTitle(editSet, 'Fatimiyyah noha')).toBe(
      'Edit set: Fatimiyyah noha',
    )
  })
})
