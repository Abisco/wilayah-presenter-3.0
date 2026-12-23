import { useEffect } from 'react'

import {
  doesTargetChainUseEnter,
  getLibraryTabKeyDigit,
  getPresenterHotkeyAction,
} from '../services'
import type {
  PresenterHotkeySurface,
  PresenterKeyboardDescriptor,
  PresenterKeyTargetShape,
} from '../services'
import type { UsePresenterSessionResult } from './use-presenter-session'

export interface UsePresenterHotkeysOptions {
  /** Alt plus a digit, from anywhere including the search box. */
  onTabShortcut?: (digit: number) => void
  onSearchShortcut?: (initialValue: string) => void
  /** Enter does nothing while the selection cannot be put on air; the console says why. */
  presentBlocked?: boolean
  /** `output` is the projector window: Enter never presents from there. */
  surface?: PresenterHotkeySurface
}

function getTargetChain(target: HTMLElement): PresenterKeyTargetShape[] {
  const chain: PresenterKeyTargetShape[] = []

  for (
    let element: HTMLElement | null = target;
    element;
    element = element.parentElement
  ) {
    chain.push({
      tagName: element.tagName,
      role: element.getAttribute('role'),
      ariaModal: element.getAttribute('aria-modal'),
      hasHref: element.hasAttribute('href'),
    })
  }

  return chain
}

export function usePresenterHotkeys(
  presenter: UsePresenterSessionResult,
  options: UsePresenterHotkeysOptions = {},
): void {
  const { applyHotkeyAction, openOutputWindow } = presenter
  const {
    onSearchShortcut,
    onTabShortcut,
    presentBlocked = false,
    surface = 'console',
  } = options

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
        isComposing: event.isComposing,
        keyCode: event.keyCode,
      }

      if (target) {
        descriptor.targetTagName = target.tagName
        descriptor.targetIsContentEditable = target.isContentEditable
        descriptor.targetUsesEnter = doesTargetChainUseEnter(getTargetChain(target))
      }

      const tabDigit =
        onTabShortcut && surface === 'console' ? getLibraryTabKeyDigit(descriptor) : null

      // Before the typing guard: the search box is where these are used, and an unhandled
      // Option+digit on a Mac would type a symbol into it. A dialog keeps its own keys.
      if (tabDigit !== null) {
        if (!target?.closest('[aria-modal="true"]')) {
          event.preventDefault()
          onTabShortcut?.(tabDigit)
        }

        return
      }

      const action = getPresenterHotkeyAction(descriptor, surface)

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

      if (action === 'present-selection' && presentBlocked) {
        return
      }

      applyHotkeyAction(action)
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    applyHotkeyAction,
    onSearchShortcut,
    onTabShortcut,
    openOutputWindow,
    presentBlocked,
    surface,
  ])
}
