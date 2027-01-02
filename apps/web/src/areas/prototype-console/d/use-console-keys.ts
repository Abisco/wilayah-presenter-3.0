import { useEffect, useRef } from 'react'

import type { Cursor } from './corpus'

interface Keys {
  cursor: Cursor
  present: () => void
  step: (delta: number) => void
  skipEntry: (delta: number) => void
  addToQueue: (target: Cursor) => void
  bump: (language: 'arabic' | 'english', delta: number) => void
  undoMarks: () => void
  toggleBlank: () => void
}

// The console's window key handler. The listener is added once and calls through a ref to the newest handler, so a
// state change during one key press can never remove and re-add the listener while the browser is still delivering that
// press. (A listener re-added mid-dispatch is skipped for that press, which made real key presses intermittently do
// nothing while synthetic ones worked.)
export function useConsoleKeys(keys: Keys) {
  const onKey = useRef<(event: KeyboardEvent) => void>(() => undefined)

  useEffect(() => {
    onKey.current = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null

      if (
        target?.closest('input, textarea, select, [contenteditable]') ||
        document.querySelector('[aria-modal="true"]')
      ) {
        return
      }

      if (event.key === ' ' && target?.closest('button, a, [role="button"]')) {
        return
      }

      if (event.altKey) {
        const bumps: Record<string, ['arabic' | 'english', number]> = {
          KeyQ: ['arabic', 2],
          KeyW: ['arabic', -2],
          KeyE: ['english', 2],
          KeyR: ['english', -2],
        }
        const hit = bumps[event.code]

        if (hit) {
          event.preventDefault()
          keys.bump(hit[0], hit[1])
        }

        return
      }

      if (event.metaKey || event.ctrlKey) {
        if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
          event.preventDefault()
          keys.undoMarks()
        }

        return
      }

      if (event.key === 'Enter' && event.shiftKey) {
        event.preventDefault()
        keys.addToQueue(keys.cursor)
      } else if (
        event.shiftKey &&
        (event.key === 'ArrowRight' || event.key === 'ArrowLeft')
      ) {
        if (!target?.closest('[data-card-text]')) {
          event.preventDefault()
          keys.skipEntry(event.key === 'ArrowRight' ? 1 : -1)
        }
      } else if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault()
        keys.step(1)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        keys.step(-1)
      } else if (event.key === 'Enter' && !target?.closest('[data-no-present]')) {
        keys.present()
      } else if (event.key.toLowerCase() === 'b' && !event.shiftKey) {
        keys.toggleBlank()
      }
    }
  })

  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey.current(event)

    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])
}
