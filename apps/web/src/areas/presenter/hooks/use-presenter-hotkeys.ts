import { useEffect } from 'react'

import { getPresenterHotkeyAction } from '../services'
import type { PresenterKeyboardDescriptor } from '../services'
import type { UsePresenterSessionResult } from './use-presenter-session'

export function usePresenterHotkeys(presenter: UsePresenterSessionResult): void {
  const { applyHotkeyAction, openOutputWindow } = presenter

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null
      const descriptor: PresenterKeyboardDescriptor = {
        key: event.key,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
      }

      if (target) {
        descriptor.targetTagName = target.tagName
        descriptor.targetIsContentEditable = target.isContentEditable
      }

      const action = getPresenterHotkeyAction(descriptor)

      if (!action) {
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
  }, [applyHotkeyAction, openOutputWindow])
}
