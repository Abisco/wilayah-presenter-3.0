import { isCreatedSlideContentId } from './library-recitations'
import { libraryTabs } from './library-tabs'
import type { LibraryTab, LibraryTabId } from './library-tabs'

export const libraryTabStorageKey = 'wilayah-presenter:v3:library-tab'

export type LibraryTabStorage = Pick<Storage, 'getItem' | 'setItem'>

export interface SelectedContentRef {
  id: string
  /** Known once the item is loaded. Saved notices have bare ids, so only their kind says whose they are. */
  kind?: string | undefined
}

/** The tab that owns a selected item, by the id prefixes or kinds its lookup lists, else the first. */
export function getLibraryTabForContent(
  content: SelectedContentRef,
  tabs: readonly LibraryTab[] = libraryTabs,
): LibraryTab {
  return (
    tabs.find(
      ({ lookup }) =>
        lookup.idPrefixes.some((prefix) => content.id.startsWith(prefix)) ||
        (content.kind !== undefined &&
          lookup.ownedKinds?.includes(content.kind) === true) ||
        (lookup.browse.kind === 'recitations' && isCreatedSlideContentId(content.id)),
    ) ?? tabs[0]!
  )
}

/** The remembered tab if it still exists, else the one that owns the selection. */
export function resolveInitialLibraryTabId(input: {
  selectedContent: SelectedContentRef
  storage: LibraryTabStorage | null
  tabs?: readonly LibraryTab[]
}): LibraryTabId {
  const { selectedContent, storage, tabs = libraryTabs } = input
  let stored: string | null = null

  try {
    stored = storage?.getItem(libraryTabStorageKey) ?? null
  } catch {
    stored = null
  }

  return (
    tabs.find((tab) => tab.id === stored) ??
    getLibraryTabForContent(selectedContent, tabs)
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
