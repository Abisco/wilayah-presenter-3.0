import type { ContentItem } from '@wilayah/domain'

import type { KeyValueStorage } from '../../../lib/browser-storage'
import type { DeckContentKind } from './deck-builder'
import { createLocalDeckLibrary } from './local-deck-library'

export type DeckLiveAction = 'present' | 'add-to-playlist'

const deckNotLiveMessages: Record<DeckLiveAction, string> = {
  present:
    'This set was not sent live: the output window cannot load it yet, and it would show "No live content selected". Nothing on the live screen changed.',
  'add-to-playlist':
    'This set was not added to the Queue: the output window cannot load it yet, and it would show "No live content selected".',
}

// Short enough for the console's two-line status card at phone width.
export const deckSelectionBlockedMessage =
  'The output cannot load this set. Preview only.'

export const deckSetBlockedNotice =
  'This set cannot go on air yet: the output window cannot load it, so it would show "No live content selected". Selecting a slide only previews it, and Present stays off.'

const deckKinds: ReadonlySet<string> = new Set<DeckContentKind>([
  'noha',
  'matam',
  'marshiya',
  'qasida',
])

export function isDeckSlideContent(content: ContentItem | null): boolean {
  return Boolean(content && deckKinds.has(content.kind) && /:slide:\d+$/.test(content.id))
}

function readOutputDeckItemIds(storage: KeyValueStorage | null): ReadonlySet<string> {
  if (!storage) {
    return new Set()
  }

  return new Set(
    createLocalDeckLibrary(storage)
      .listContentItems()
      .map((item) => item.id),
  )
}

export function getDeckLiveBlockReason(
  storage: KeyValueStorage | null,
  items: readonly ContentItem[],
  action: DeckLiveAction = 'present',
): string | null {
  const outputItemIds = readOutputDeckItemIds(storage)

  return items.every((item) => outputItemIds.has(item.id))
    ? null
    : deckNotLiveMessages[action]
}

/** Why a whole set cannot go on air, or null when the output can load every slide. */
export function getDeckSetBlockReason(
  storage: KeyValueStorage | null,
  slides: readonly ContentItem[],
): string | null {
  const outputItemIds = readOutputDeckItemIds(storage)

  return slides.every((slide) => outputItemIds.has(slide.id))
    ? null
    : deckSetBlockedNotice
}

/** Why Present must stay off for this selection, or null when it is not a set or the output can load it. */
export function getDeckSelectionBlockReason(
  storage: KeyValueStorage | null,
  content: ContentItem | null,
): string | null {
  if (!content || !isDeckSlideContent(content)) {
    return null
  }

  return readOutputDeckItemIds(storage).has(content.id)
    ? null
    : deckSelectionBlockedMessage
}
