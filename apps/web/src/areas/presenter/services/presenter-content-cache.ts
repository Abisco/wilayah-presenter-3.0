import { contentKinds } from '@wilayah/domain'
import type { ContentItem, ContentKind } from '@wilayah/domain'

import type { KeyValueStorage } from '../../../lib/browser-storage'
import { isEditedReligiousContent } from './presentation-edit'

export const presenterContentCacheStorageKey =
  'wilayah-presenter:v3:presenter-content-cache'
export const maxStoredPresenterContentItems = 250

interface StoredPresenterContentCache {
  schemaVersion: 1
  items: readonly ContentItem[]
}

export function readPresenterContentCache(
  storage: KeyValueStorage,
): readonly ContentItem[] {
  const rawValue = storage.getItem(presenterContentCacheStorageKey)

  if (!rawValue) {
    return []
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)
    const items = readStoredItems(parsedValue)

    return items.flatMap((item) => (isCacheablePresenterContentItem(item) ? [item] : []))
  } catch {
    return []
  }
}

export function rememberPresenterContentCacheItems(
  storage: KeyValueStorage,
  items: readonly ContentItem[],
): readonly ContentItem[] {
  const nextItems = mergePresenterContentCacheItems(
    readPresenterContentCache(storage),
    items,
  )

  writePresenterContentCache(storage, nextItems)

  return nextItems
}

export function writePresenterContentCache(
  storage: KeyValueStorage,
  items: readonly ContentItem[],
): void {
  const stored: StoredPresenterContentCache = {
    schemaVersion: 1,
    items: mergePresenterContentCacheItems([], items),
  }

  storage.setItem(presenterContentCacheStorageKey, JSON.stringify(stored))
}

export function mergePresenterContentCacheItems(
  existingItems: readonly ContentItem[],
  incomingItems: readonly ContentItem[],
): readonly ContentItem[] {
  const itemsById = new Map<string, ContentItem>()

  for (const item of [...existingItems, ...incomingItems]) {
    if (!isCacheablePresenterContentItem(item)) {
      continue
    }

    itemsById.delete(item.id)
    itemsById.set(item.id, item)
  }

  return [...itemsById.values()].slice(-maxStoredPresenterContentItems)
}

export function isCacheablePresenterContentItem(value: unknown): value is ContentItem {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    isContentKind(value.kind) &&
    value.kind !== 'quran_verse' &&
    value.moderationState === 'approved_public' &&
    Array.isArray(value.segments) &&
    isRecord(value.source) &&
    typeof value.source.label === 'string' &&
    Array.isArray(value.tags) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string' &&
    !isEditedReligiousContent(value as unknown as ContentItem)
  )
}

function readStoredItems(value: unknown): readonly unknown[] {
  if (Array.isArray(value)) {
    return value
  }

  if (isRecord(value) && value.schemaVersion === 1 && Array.isArray(value.items)) {
    return value.items
  }

  return []
}

function isContentKind(value: unknown): value is ContentKind {
  return typeof value === 'string' && contentKinds.includes(value as ContentKind)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}
