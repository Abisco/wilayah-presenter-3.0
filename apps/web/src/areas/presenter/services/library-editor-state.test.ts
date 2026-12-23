import { describe, expect, it } from 'vitest'

import {
  browserOnlySaveLabel,
  browserOnlySetNotice,
  closeLibraryEditor,
  closedLibraryEditors,
  getBrowserOnlySaveMessage,
  getLibraryEditorKey,
  getSearchResultAction,
  getLibraryEditorTitle,
  openLibraryEditor,
  pickFocusTarget,
  shouldCloseEditorOnKey,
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

describe('Esc in an editor', () => {
  const key = { defaultPrevented: false, isComposing: false, key: 'Escape' }

  it('closes it', () => {
    expect(shouldCloseEditorOnKey(key)).toBe(true)
  })

  it('leaves Esc alone when something already used it, an IME is composing, or it is another key', () => {
    expect(shouldCloseEditorOnKey({ ...key, defaultPrevented: true })).toBe(false)
    expect(shouldCloseEditorOnKey({ ...key, isComposing: true })).toBe(false)
    expect(shouldCloseEditorOnKey({ ...key, key: 'Enter' })).toBe(false)
  })
})

describe('where focus goes when an editor closes', () => {
  const drawn = { isConnected: true, getClientRects: () => [{}] }
  const hidden = { isConnected: true, getClientRects: () => [] }
  const gone = { isConnected: false, getClientRects: () => [{}] }
  const tab = { isConnected: true, getClientRects: () => [{}], name: 'tab' }

  it('goes to the opener while it is on the page and drawn', () => {
    expect(pickFocusTarget([drawn, tab])).toBe(drawn)
  })

  it('falls back to the active tab when the opener is detached or hidden, or missing', () => {
    expect(pickFocusTarget([gone, tab])).toBe(tab)
    expect(pickFocusTarget([hidden, tab])).toBe(tab)
    expect(pickFocusTarget([null, tab])).toBe(tab)
  })

  it('goes nowhere rather than to a control that cannot take it', () => {
    expect(pickFocusTarget([gone, hidden, null])).toBeNull()
  })
})

describe('a set that only this browser holds', () => {
  it('says Save makes a copy, and that nothing here stores edits', () => {
    expect(browserOnlySaveLabel).toMatch(/copy/i)
    expect(browserOnlySetNotice).toMatch(/only in this browser/i)
    expect(getBrowserOnlySaveMessage('Sign in to save.')).toBe(
      'This set lives only in this browser, so edits cannot be stored here. Sign in to save.',
    )
  })
})

describe('Present or Add on a search result', () => {
  it('does what was asked for a set the output can show', () => {
    expect(getSearchResultAction(null, 'present')).toBe('present')
    expect(getSearchResultAction(null, 'add')).toBe('add')
  })

  it('only selects a set the output cannot show, for either button', () => {
    expect(getSearchResultAction('Preview only.', 'present')).toBe('select')
    expect(getSearchResultAction('Preview only.', 'add')).toBe('select')
  })
})
