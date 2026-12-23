import { useCallback, useState } from 'react'

import { getLibraryTab, getLibraryTabForShortcut } from '../services'
import type { LibraryTab, LibraryTabId } from '../services'

export interface LibraryTabController {
  /** Spread into the hotkey options. Opening a tab never changes the selection or what is on air. */
  hotkeys: {
    hasTabShortcut: (digit: number) => boolean
    onTabShortcut: (digit: number) => void
  }
  setTab: (id: LibraryTabId) => void
  tab: LibraryTab
}

export function useLibraryTab(): LibraryTabController {
  const [tabId, setTab] = useState<LibraryTabId>('quran')
  const hasTabShortcut = useCallback(
    (digit: number) => getLibraryTabForShortcut(digit) !== null,
    [],
  )
  const onTabShortcut = useCallback((digit: number) => {
    const next = getLibraryTabForShortcut(digit)

    if (next) {
      setTab(next.id)
    }
  }, [])

  return {
    hotkeys: { hasTabShortcut, onTabShortcut },
    setTab,
    tab: getLibraryTab(tabId),
  }
}
