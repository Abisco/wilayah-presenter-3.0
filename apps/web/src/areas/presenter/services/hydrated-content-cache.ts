import type { ContentItem } from '@wilayah/domain'

import { isEditedReligiousContent } from './presentation-edit'
import { getPhaseOneContentItem } from './phase-one-content'
import type { PhaseOneQuranLibrary } from './phase-one-content'

export const maxHydratedPresenterContentItems = 80

/** Fetched library content, newest last. Edited religious text is skipped: library text only. */
export function mergeHydratedPresenterContentItems(
  currentItems: readonly ContentItem[],
  incomingItems: readonly ContentItem[],
): readonly ContentItem[] {
  const itemsById = new Map<string, ContentItem>()

  for (const item of [
    ...currentItems,
    ...incomingItems.filter((item) => !isEditedReligiousContent(item)),
  ]) {
    itemsById.delete(item.id)
    itemsById.set(item.id, item)
  }

  return [...itemsById.values()].slice(-maxHydratedPresenterContentItems)
}

/** Library items then fetched ones, once per id, so a pick never has a twin for neighbour lookup. */
export function getPresenterNavigationItems(
  libraryItems: readonly ContentItem[],
  hydratedItems: readonly ContentItem[],
): readonly ContentItem[] {
  return [
    ...new Map(
      [...libraryItems, ...hydratedItems].map((item) => [item.id, item]),
    ).values(),
  ]
}

/** The session's own copy first, then the Quran library, then the cache. */
export function getPresenterContentItem(
  contentId: string,
  library: { quran: PhaseOneQuranLibrary },
  contentById: ReadonlyMap<string, ContentItem>,
  activeContentSnapshot?: ContentItem,
): ContentItem | null {
  if (activeContentSnapshot?.id === contentId) {
    return activeContentSnapshot
  }

  return (
    getPhaseOneContentItem(contentId, library.quran) ?? contentById.get(contentId) ?? null
  )
}
