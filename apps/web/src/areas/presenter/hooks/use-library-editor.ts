import { useCallback, useEffect, useRef, useState } from 'react'

import {
  closeLibraryEditor,
  closedLibraryEditors,
  openLibraryEditor,
  pickFocusTarget,
  toggleLibraryEditor,
} from '../services'
import type { LibraryEditorState, LibraryEditorTarget } from '../services'

export interface LibraryEditorController {
  close: () => void
  /** Closes the editor, if one is open, and puts focus back where it came from. For Back, Esc and Alt+digit. */
  closeAndRestoreFocus: () => void
  open: (target: LibraryEditorTarget, opener?: HTMLElement | null) => void
  state: LibraryEditorState
  toggle: (target: LibraryEditorTarget, opener?: HTMLElement | null) => void
}

/** Which editor shows over the Library list. Opening and closing never touch the selection or what is on air. */
export function useLibraryEditor(): LibraryEditorController {
  const [state, setState] = useState<LibraryEditorState>(closedLibraryEditors)
  const stateRef = useRef(state)
  const openerRef = useRef<HTMLElement | null>(null)
  const [restoreRequest, setRestoreRequest] = useState(0)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const open = useCallback((target: LibraryEditorTarget, opener?: HTMLElement | null) => {
    openerRef.current = opener ?? null
    setState((current) => openLibraryEditor(current, target))
  }, [])
  const toggle = useCallback(
    (target: LibraryEditorTarget, opener?: HTMLElement | null) => {
      openerRef.current = opener ?? null
      setState((current) => toggleLibraryEditor(current, target))
    },
    [],
  )
  const close = useCallback(() => setState(closeLibraryEditor), [])
  const closeAndRestoreFocus = useCallback(() => {
    if (!stateRef.current.active) {
      return
    }

    setState(closeLibraryEditor)
    setRestoreRequest((current) => current + 1)
  }, [])

  // The opener can live in the list the editor hides, or in a tab that was just left. It takes
  // focus once drawn again; if it is gone, the active Library tab does.
  useEffect(() => {
    if (restoreRequest === 0) {
      return
    }

    pickFocusTarget([
      openerRef.current,
      document.querySelector<HTMLElement>(
        '[data-library-tab-strip] [aria-pressed="true"]',
      ),
    ])?.focus({ preventScroll: true })
  }, [restoreRequest])

  return { close, closeAndRestoreFocus, open, state, toggle }
}
