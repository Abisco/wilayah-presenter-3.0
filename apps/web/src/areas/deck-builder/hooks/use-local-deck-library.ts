import { useMemo, useState } from 'react'
import type { ContentItem } from '@wilayah/domain'

import { getBrowserStorage } from '../../../lib/browser-storage'
import {
  createContentItemsFromDeckSetDraft,
  createContentItemsFromLocalDeckDrafts,
  createLocalDeckLibrary,
} from '../services'
import type { DeckSetDraft } from '../services'

export interface SavedDeckResult {
  draft: DeckSetDraft
  items: readonly ContentItem[]
}

export interface UseLocalDeckLibraryResult {
  decks: readonly DeckSetDraft[]
  items: readonly ContentItem[]
  saveDeck: (draft: DeckSetDraft) => SavedDeckResult
  deleteDeck: (id: string) => void
}

export function useLocalDeckLibrary(): UseLocalDeckLibraryResult {
  const storage = useMemo(() => getBrowserStorage(), [])
  const library = useMemo(
    () => (storage ? createLocalDeckLibrary(storage) : null),
    [storage],
  )
  const [decks, setDecks] = useState<readonly DeckSetDraft[]>(() => library?.list() ?? [])
  const items = useMemo(() => createContentItemsFromLocalDeckDrafts(decks), [decks])

  function saveDeck(draft: DeckSetDraft): SavedDeckResult {
    if (!library) {
      throw new Error('Local deck storage is unavailable.')
    }

    const savedDraft = library.save(draft)

    setDecks(library.list())

    return {
      draft: savedDraft,
      items: createContentItemsFromDeckSetDraft(savedDraft),
    }
  }

  function deleteDeck(id: string): void {
    if (!library) {
      throw new Error('Local deck storage is unavailable.')
    }

    library.remove(id)
    setDecks(library.list())
  }

  return {
    decks,
    items,
    saveDeck,
    deleteDeck,
  }
}
