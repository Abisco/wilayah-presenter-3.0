import type { ContentItem } from '@wilayah/domain'

import type { KeyValueStorage } from '../../../lib/browser-storage'
import { createContentItemsFromDeckSetDraft, validateDeckSetDraft } from './deck-builder'
import type { DeckSetDraft } from './deck-builder'

export type LocalDeckSearchField = 'title' | 'sourceNote' | 'slide' | 'chorus' | 'tag'

export interface LocalDeckSearchResult {
  draft: DeckSetDraft
  matchedFields: readonly LocalDeckSearchField[]
}

export interface LocalDeckLibrarySaveOptions {
  now?: Date
}

export interface LocalDeckLibrary {
  list(): readonly DeckSetDraft[]
  listContentItems(): readonly ContentItem[]
  search(term: string): readonly LocalDeckSearchResult[]
  save(draft: DeckSetDraft, options?: LocalDeckLibrarySaveOptions): DeckSetDraft
  remove(id: string): void
  clear(): void
}

export const localDeckLibraryStorageKey = 'wilayah-presenter:v3:deck-library'

const maxStoredDecks = 100
const localDeckSearchFieldWeights: Record<LocalDeckSearchField, number> = {
  title: 600,
  tag: 420,
  chorus: 360,
  slide: 320,
  sourceNote: 120,
}

export function createLocalDeckLibrary(storage: KeyValueStorage): LocalDeckLibrary {
  return {
    list() {
      return readLocalDeckSetDrafts(storage)
    },
    listContentItems() {
      return createContentItemsFromLocalDeckDrafts(readLocalDeckSetDrafts(storage))
    },
    search(term) {
      return searchLocalDeckDrafts(term, readLocalDeckSetDrafts(storage))
    },
    save(draft, options = {}) {
      validateDeckSetDraft(draft)

      const storedDecks = readLocalDeckSetDrafts(storage)
      const existingDeck = storedDecks.find((candidate) => candidate.id === draft.id)
      const now = options.now ?? new Date()
      const savedDraft: DeckSetDraft = {
        ...draft,
        createdAt: existingDeck?.createdAt ?? draft.createdAt,
        updatedAt: now.toISOString(),
      }
      const nextDecks = [
        savedDraft,
        ...storedDecks.filter((candidate) => candidate.id !== draft.id),
      ].slice(0, maxStoredDecks)

      writeLocalDeckSetDrafts(storage, nextDecks)

      return savedDraft
    },
    remove(id) {
      writeLocalDeckSetDrafts(
        storage,
        readLocalDeckSetDrafts(storage).filter((draft) => draft.id !== id),
      )
    },
    clear() {
      storage.removeItem(localDeckLibraryStorageKey)
    },
  }
}

/**
 * The decks a window holds after another window changed storage. A window keeps every deck it
 * already loaded, as loaded, and gains the new ones: a deck removed or rewritten elsewhere never
 * empties or changes the hall mid-service, and never makes a set vanish from the console's list.
 * Whether the output can still show a deck is asked of storage itself, not of this list.
 */
export function reconcileLocalDecks(
  loaded: readonly DeckSetDraft[],
  stored: readonly DeckSetDraft[],
): readonly DeckSetDraft[] {
  const loadedIds = new Set(loaded.map((deck) => deck.id))

  return [...loaded, ...stored.filter((deck) => !loadedIds.has(deck.id))]
}

export function createContentItemsFromLocalDeckDrafts(
  drafts: readonly DeckSetDraft[],
): readonly ContentItem[] {
  return drafts.flatMap((draft) => [...createContentItemsFromDeckSetDraft(draft)])
}

export function searchLocalDeckDrafts(
  term: string,
  drafts: readonly DeckSetDraft[],
): readonly LocalDeckSearchResult[] {
  const normalizedTerm = normalizeLocalDeckSearchTerm(term)

  if (!normalizedTerm) {
    return []
  }

  return drafts
    .map((draft, index) => ({
      result: {
        draft,
        matchedFields: getLocalDeckMatchedFields(draft, normalizedTerm),
      },
      index,
    }))
    .filter((entry): entry is { result: LocalDeckSearchResult; index: number } => {
      return entry.result.matchedFields.length > 0
    })
    .sort((leftEntry, rightEntry) => {
      const fieldScore =
        getLocalDeckFieldScore(rightEntry.result) -
        getLocalDeckFieldScore(leftEntry.result)

      if (fieldScore !== 0) {
        return fieldScore
      }

      const updatedAtScore =
        Date.parse(rightEntry.result.draft.updatedAt) -
        Date.parse(leftEntry.result.draft.updatedAt)

      if (updatedAtScore !== 0 && !Number.isNaN(updatedAtScore)) {
        return updatedAtScore
      }

      return leftEntry.index - rightEntry.index
    })
    .map((entry) => entry.result)
}

export function readLocalDeckSetDrafts(
  storage: KeyValueStorage,
): readonly DeckSetDraft[] {
  const rawValue = storage.getItem(localDeckLibraryStorageKey)

  if (!rawValue) {
    return []
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)

    if (!Array.isArray(parsedValue)) {
      return []
    }

    return parsedValue.flatMap((item) => {
      const draft = parseStoredDeckSetDraft(item)

      return draft ? [draft] : []
    })
  } catch {
    return []
  }
}

export function writeLocalDeckSetDrafts(
  storage: KeyValueStorage,
  drafts: readonly DeckSetDraft[],
): void {
  storage.setItem(
    localDeckLibraryStorageKey,
    JSON.stringify(drafts.slice(0, maxStoredDecks)),
  )
}

function parseStoredDeckSetDraft(value: unknown): DeckSetDraft | null {
  if (!isRecord(value) || value.schemaVersion !== 1) {
    return null
  }

  try {
    const draft = value as unknown as DeckSetDraft

    validateDeckSetDraft(draft)

    return draft
  } catch {
    return null
  }
}

function getLocalDeckMatchedFields(
  draft: DeckSetDraft,
  normalizedTerm: string,
): readonly LocalDeckSearchField[] {
  const fields: LocalDeckSearchField[] = []

  if (matches(draft.title, normalizedTerm)) {
    fields.push('title')
  }

  if (matches(draft.sourceNote, normalizedTerm)) {
    fields.push('sourceNote')
  }

  if (draft.tags.some((tag) => matches(tag.label, normalizedTerm))) {
    fields.push('tag')
  }

  if (getDeckSlideSearchValues(draft).some((value) => matches(value, normalizedTerm))) {
    fields.push('slide')
  }

  if (getDeckChorusSearchValues(draft).some((value) => matches(value, normalizedTerm))) {
    fields.push('chorus')
  }

  return fields
}

function getDeckSlideSearchValues(draft: DeckSetDraft): readonly string[] {
  return draft.sections.flatMap((section) =>
    section.slides.flatMap((slide) => [
      slide.title ?? '',
      slide.notes ?? '',
      ...slide.sourceLines.map((line) => line.text),
      ...slide.translationLines.map((line) => line.text),
      ...slide.transliterationLines.map((line) => line.text),
    ]),
  )
}

function getDeckChorusSearchValues(draft: DeckSetDraft): readonly string[] {
  return draft.choruses.flatMap((chorus) => [
    chorus.label,
    ...chorus.sourceLines.map((line) => line.text),
    ...chorus.translationLines.map((line) => line.text),
    ...chorus.transliterationLines.map((line) => line.text),
  ])
}

function getLocalDeckFieldScore(result: LocalDeckSearchResult): number {
  return Math.max(
    ...result.matchedFields.map((field) => localDeckSearchFieldWeights[field]),
    0,
  )
}

function matches(value: string | undefined, normalizedTerm: string): boolean {
  const normalizedValue = normalizeLocalDeckSearchTerm(value ?? '')

  return (
    normalizedValue.includes(normalizedTerm) ||
    normalizedTerm.split(' ').every((token) => normalizedValue.includes(token))
  )
}

function normalizeLocalDeckSearchTerm(term: string): string {
  return term
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[-_]/g, ' ')
    .replace(/\s+/g, ' ')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
