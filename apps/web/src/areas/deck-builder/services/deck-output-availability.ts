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

export const deckSelectionDifferentMessage =
  'The output holds different text. Preview only.'

const deckNotLiveDifferentMessage =
  'This set was not sent live: the text here differs from the copy the output holds, so the hall would show other words. Save it first. Nothing on the live screen changed.'

export const deckSetBlockedNotice =
  'This set cannot go on air yet: the output window does not hold these slides with these words, so it would show "No live content selected" or other text. Selecting a slide only previews it, and Present stays off.'

const deckKinds: ReadonlySet<string> = new Set<DeckContentKind>([
  'noha',
  'matam',
  'marshiya',
  'qasida',
])

// A local set's slides are `deck:<...>:slide:NN`, a cloud set's `<uuid>:slide:NN`.
const deckSlideIdPattern =
  /^(deck:.+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):slide:\d+$/i

/** Whether an id is the id of a slide of a created set. Ids alone cannot say which kind it is. */
export function isDeckSlideContentId(contentId: string): boolean {
  return deckSlideIdPattern.test(contentId)
}

export function isDeckSlideContent(content: ContentItem | null): boolean {
  return Boolean(
    content && deckKinds.has(content.kind) && isDeckSlideContentId(content.id),
  )
}

function readOutputDeckItems(
  storage: KeyValueStorage | null,
): ReadonlyMap<string, ContentItem> {
  if (!storage) {
    return new Map()
  }

  return new Map(
    createLocalDeckLibrary(storage)
      .listContentItems()
      .map((item) => [item.id, item]),
  )
}

type OutputSlideState = 'loadable' | 'missing' | 'different'

// The output shows its stored copy, so a slide whose words differ from it would put other
// words in the hall than the console shows.
function getOutputSlideState(
  outputItems: ReadonlyMap<string, ContentItem>,
  item: ContentItem,
): OutputSlideState {
  const stored = outputItems.get(item.id)

  if (!stored) {
    return 'missing'
  }

  return hasSameWords(stored, item) ? 'loadable' : 'different'
}

// Ids and timestamps are not words: a set opened for editing and parsed again keeps its words.
function hasSameWords(left: ContentItem, right: ContentItem): boolean {
  const words = (item: ContentItem) =>
    JSON.stringify([
      item.title,
      item.segments.map(({ language, role, text }) => [role, language, text]),
    ])

  return words(left) === words(right)
}

export function getDeckLiveBlockReason(
  storage: KeyValueStorage | null,
  items: readonly ContentItem[],
  action: DeckLiveAction = 'present',
): string | null {
  const outputItems = readOutputDeckItems(storage)
  const states = items.map((item) => getOutputSlideState(outputItems, item))

  if (states.every((state) => state === 'loadable')) {
    return null
  }

  return states.includes('missing') || action === 'add-to-playlist'
    ? deckNotLiveMessages[action]
    : deckNotLiveDifferentMessage
}

/** Why a whole set cannot go on air, or null when the output holds every slide with the same words. */
export function getDeckSetBlockReason(
  storage: KeyValueStorage | null,
  slides: readonly ContentItem[],
): string | null {
  const outputItems = readOutputDeckItems(storage)

  return slides.every((slide) => getOutputSlideState(outputItems, slide) === 'loadable')
    ? null
    : deckSetBlockedNotice
}

/** Why Present must stay off for this selection, or null when it is not a set or the output holds the same words. */
export function getDeckSelectionBlockReason(
  storage: KeyValueStorage | null,
  content: ContentItem | null,
): string | null {
  if (!content || !isDeckSlideContent(content)) {
    return null
  }

  const state = getOutputSlideState(readOutputDeckItems(storage), content)

  if (state === 'loadable') {
    return null
  }

  return state === 'missing' ? deckSelectionBlockedMessage : deckSelectionDifferentMessage
}
