import { useCallback, useState } from 'react'

import { getLibraryTab, getLibraryTabForShortcut } from '../services'
import type { LibraryTab, LibraryTabId } from '../services'

export interface LibraryTabController {
  /** Alt plus a digit: opens that tab if there is one. Selection and what is on air never change. */
  onTabShortcut: (digit: number) => void
  setTab: (id: LibraryTabId) => void
  tab: LibraryTab
}

export function useLibraryTab(): LibraryTabController {
  const [tabId, setTab] = useState<LibraryTabId>('quran')
  const onTabShortcut = useCallback((digit: number) => {
    const next = getLibraryTabForShortcut(digit)

    if (next) {
      setTab(next.id)
    }
  }, [])

  return { onTabShortcut, setTab, tab: getLibraryTab(tabId) }
}
