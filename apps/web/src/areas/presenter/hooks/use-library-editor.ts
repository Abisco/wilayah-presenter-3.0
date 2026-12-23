import { useCallback, useEffect, useRef, useState } from 'react'

import {
  closeLibraryEditor,
  closedLibraryEditors,
  openLibraryEditor,
  toggleLibraryEditor,
} from '../services'
import type { LibraryEditorState, LibraryEditorTarget } from '../services'

export interface LibraryEditorController {
  close: () => void
  /** Closes and puts focus back on the control that opened the editor. For Back and Esc. */
  closeAndRestoreFocus: () => void
  open: (target: LibraryEditorTarget, opener?: HTMLElement | null) => void
  state: LibraryEditorState
  toggle: (target: LibraryEditorTarget, opener?: HTMLElement | null) => void
}

/** Which editor shows over the Library list. Opening and closing never touch the selection or what is on air. */
export function useLibraryEditor(): LibraryEditorController {
  const [state, setState] = useState<LibraryEditorState>(closedLibraryEditors)
  const openerRef = useRef<HTMLElement | null>(null)
  const [restoreRequest, setRestoreRequest] = useState(0)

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
    setState(closeLibraryEditor)
    setRestoreRequest((current) => current + 1)
  }, [])

  // The opener can live in the list the editor hides, so it takes focus only once the list shows again.
  useEffect(() => {
    if (restoreRequest > 0 && openerRef.current?.isConnected) {
      openerRef.current.focus({ preventScroll: true })
    }
  }, [restoreRequest])

  return { close, closeAndRestoreFocus, open, state, toggle }
}
