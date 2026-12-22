import { useEffect } from 'react'

import { getPresenterHotkeyAction } from '../services'
import type { PresenterKeyboardDescriptor } from '../services'
import type { UsePresenterSessionResult } from './use-presenter-session'

export interface UsePresenterHotkeysOptions {
  onSearchShortcut?: (initialValue: string) => void
}

export function usePresenterHotkeys(
  presenter: UsePresenterSessionResult,
  options: UsePresenterHotkeysOptions = {},
): void {
  const { applyHotkeyAction, openOutputWindow } = presenter
  const { onSearchShortcut } = options

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null
      const descriptor: PresenterKeyboardDescriptor = {
        key: event.key,
        code: event.code,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        repeat: event.repeat,
      }

      if (target) {
        descriptor.targetTagName = target.tagName
        descriptor.targetIsContentEditable = target.isContentEditable
        descriptor.targetUsesEnter = Boolean(
          target.closest(
            'button, a[href], summary, [role="button"], dialog, [role="dialog"], [aria-modal="true"]',
          ),
        )
      }

      const action = getPresenterHotkeyAction(descriptor)

      if (!action) {
        return
      }

      if (action === 'focus-search') {
        if (!onSearchShortcut) {
          return
        }

        event.preventDefault()
        onSearchShortcut(event.key)
        return
      }

      event.preventDefault()

      if (action === 'open-output') {
        openOutputWindow()
        return
      }

      applyHotkeyAction(action)
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [applyHotkeyAction, onSearchShortcut, openOutputWindow])
}
