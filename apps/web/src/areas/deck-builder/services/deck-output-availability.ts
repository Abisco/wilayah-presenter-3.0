import type { ContentItem } from '@wilayah/domain'

import type { KeyValueStorage } from '../../../lib/browser-storage'
import { createLocalDeckLibrary } from './local-deck-library'

export type DeckLiveAction = 'present' | 'add-to-playlist'

const deckNotLiveMessages: Record<DeckLiveAction, string> = {
  present:
    'This set was not sent live: the output window cannot load it yet, and it would show "No live content selected". Nothing on the live screen changed.',
  'add-to-playlist':
    'This set was not added to the playlist: the output window cannot load it yet, and it would show "No live content selected".',
}

export function getDeckLiveBlockReason(
  storage: KeyValueStorage | null,
  items: readonly ContentItem[],
  action: DeckLiveAction = 'present',
): string | null {
  const deckNotLiveMessage = deckNotLiveMessages[action]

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
