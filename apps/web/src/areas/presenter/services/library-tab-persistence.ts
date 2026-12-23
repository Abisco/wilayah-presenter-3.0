import { libraryTabs } from './library-tabs'
import type { LibraryTab, LibraryTabId } from './library-tabs'

export const libraryTabStorageKey = 'wilayah-presenter:v3:library-tab'

export type LibraryTabStorage = Pick<Storage, 'getItem' | 'setItem'>

/** The tab that owns a selected item: a sequence tab by id prefix, else the first. */
export function getLibraryTabForContentId(
  contentId: string,
  tabs: readonly LibraryTab[] = libraryTabs,
): LibraryTab {
  return (
    tabs.find(
      ({ lookup }) =>
        lookup.browse.kind === 'sequence' && contentId.startsWith(lookup.browse.idPrefix),
    ) ?? tabs[0]!
  )
}

/** The remembered tab if it still exists, else the one that owns the selection. */
export function resolveInitialLibraryTabId(input: {
  selectedContentId: string
  storage: LibraryTabStorage | null
  tabs?: readonly LibraryTab[]
}): LibraryTabId {
  const { selectedContentId, storage, tabs = libraryTabs } = input
  let stored: string | null = null

  try {
    stored = storage?.getItem(libraryTabStorageKey) ?? null
  } catch {
    stored = null
  }

  return (
    tabs.find((tab) => tab.id === stored) ??
    getLibraryTabForContentId(selectedContentId, tabs)
  ).id
}

export function storeLibraryTabId(
  storage: LibraryTabStorage | null,
  id: LibraryTabId,
): void {
  try {
    storage?.setItem(libraryTabStorageKey, id)
  } catch {
    // Not remembered, but the tab still works.
  }
}
