import { useMemo } from 'react'

import type { ContentItem } from '@wilayah/domain'

import type { DeckSetDraft } from '../../deck-builder/services'
import { mergeById } from '../services'

interface DeckSource {
  decks: readonly DeckSetDraft[]
  items: readonly ContentItem[]
}

export interface CreatedSets {
  cloudDeckIds: ReadonlySet<string>
  items: readonly ContentItem[]
  savedDecks: readonly DeckSetDraft[]
}

// Both libraries, so a set the output cannot load is visible next to the ones it can.
export function useCreatedSets(cloud: DeckSource, local: DeckSource): CreatedSets {
  const savedDecks = useMemo(
    () => mergeById(cloud.decks, local.decks),
    [cloud.decks, local.decks],
  )
  const cloudDeckIds = useMemo(
    () => new Set(cloud.decks.map((deck) => deck.id)),
    [cloud.decks],
  )
  const items = useMemo(
    () => mergeById(cloud.items, local.items),
    [cloud.items, local.items],
  )

  return { cloudDeckIds, items, savedDecks }
}
