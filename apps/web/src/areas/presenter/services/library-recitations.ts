import type { ContentItem } from '@wilayah/domain'

import {
  getDeckSequenceId,
  isDeckSlideContent,
  isDeckSlideContentId,
} from '../../deck-builder/services'
import type { DeckSetDraft } from '../../deck-builder/services'

export interface RecitationSet {
  id: string
  kind: ContentItem['kind']
  slides: readonly ContentItem[]
  title: string
  updatedAt: string
}

/** The sets of created slides, newest first, with each set's slides in order. A slide held twice counts once. */
export function groupRecitationSets(
  items: readonly ContentItem[],
): readonly RecitationSet[] {
  const bySet = new Map<string, Map<string, ContentItem>>()

  for (const item of items) {
    if (!isDeckSlideContent(item)) {
      continue
    }

    const setId =
      item.sequence?.id ?? getDeckSequenceId(item.id.replace(/:slide:\d+$/, ''))
    const slides = bySet.get(setId) ?? new Map<string, ContentItem>()

    slides.set(item.id, item)
    bySet.set(setId, slides)
  }

  return [...bySet.entries()]
    .map(([id, slides]) => {
      const ordered = [...slides.values()].sort((left, right) =>
        (left.sequence?.sortKey ?? left.id).localeCompare(
          right.sequence?.sortKey ?? right.id,
        ),
      )
      const first = ordered[0]!

      return {
        id,
        kind: first.kind,
        slides: ordered,
        title: first.source.workLabel ?? first.title,
        updatedAt: first.updatedAt,
      }
    })
    .sort(
      (left, right) =>
        right.updatedAt.localeCompare(left.updatedAt) ||
        left.title.localeCompare(right.title),
    )
}

export function getRecitationSetOfContentId(
  sets: readonly RecitationSet[],
  contentId: string,
): RecitationSet | null {
  return sets.find((set) => set.slides.some((slide) => slide.id === contentId)) ?? null
}

/** One list from several sources; the first copy of an id wins. */
export function mergeById<T extends { id: string }>(
  ...lists: ReadonlyArray<readonly T[]>
): readonly T[] {
  const merged = new Map<string, T>()

  for (const entry of lists.flat()) {
    if (!merged.has(entry.id)) {
      merged.set(entry.id, entry)
    }
  }

  return [...merged.values()]
}

export function isCreatedSlideContentId(contentId: string): boolean {
  return isDeckSlideContentId(contentId)
}

/**
 * The saved set a Recitations set came from. Slides name their set by sequence id
 * (`deck:<id>`), while a cloud set's own id is the bare uuid, so both are compared as sequence ids.
 */
export function findDeckOfSet(
  decks: readonly DeckSetDraft[],
  setId: string,
): DeckSetDraft | null {
  return decks.find((deck) => getDeckSequenceId(deck.id) === setId) ?? null
}
