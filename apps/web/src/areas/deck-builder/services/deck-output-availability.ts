import type { ContentItem } from '@wilayah/domain'

import type { KeyValueStorage } from '../../../lib/browser-storage'
import { createLocalDeckLibrary } from './local-deck-library'

export const deckNotLiveMessage =
  'This set was not sent live: the output window cannot load it yet, and it would show "No live content selected". Nothing on the live screen changed.'

export function getDeckLiveBlockReason(
  storage: KeyValueStorage | null,
  items: readonly ContentItem[],
): string | null {
  if (!storage) {
    return deckNotLiveMessage
  }

  const outputItemIds = new Set(
    createLocalDeckLibrary(storage)
      .listContentItems()
      .map((item) => item.id),
  )

  return items.every((item) => outputItemIds.has(item.id)) ? null : deckNotLiveMessage
}
