import { useCallback, useMemo, useState } from 'react'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  getLibraryTab,
  getLibraryTabForShortcut,
  resolveInitialLibraryTabId,
  storeLibraryTabId,
} from '../services'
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

/**
 * The selection only picks the first tab, when none was remembered: the selection's own. Its kind
 * counts once the item is loaded, because a saved notice's id says nothing about whose it is.
 */
export function useLibraryTab(
  selectedContentId: string,
  selectedContent: { id: string; kind: string } | null,
): LibraryTabController {
  const storage = useMemo(() => getBrowserStorage(), [])
  const [tabId, setTabId] = useState<LibraryTabId>(() =>
    resolveInitialLibraryTabId({
      selectedContent: {
        id: selectedContentId,
        kind:
          selectedContent?.id === selectedContentId ? selectedContent.kind : undefined,
      },
      storage,
    }),
  )
  const setTab = useCallback(
    (id: LibraryTabId) => {
      setTabId(id)
      storeLibraryTabId(storage, id)
    },
    [storage],
  )
  const hasTabShortcut = useCallback(
    (digit: number) => getLibraryTabForShortcut(digit) !== null,
    [],
  )
  const onTabShortcut = useCallback(
    (digit: number) => {
      const next = getLibraryTabForShortcut(digit)

      if (next) {
        setTab(next.id)
      }
    },
    [setTab],
  )

  return { hotkeys: { hasTabShortcut, onTabShortcut }, setTab, tab: getLibraryTab(tabId) }
}
