import { describe, expect, it } from 'vitest'

import {
  getLibraryTabForContentId,
  libraryTabStorageKey,
  resolveInitialLibraryTabId,
  storeLibraryTabId,
} from './library-tab-persistence'

const hadithId = 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:4'
const verseId = 'quran:1:1'

function storageWith(value: string | null) {
  const data = new Map<string, string>(
    value === null ? [] : [[libraryTabStorageKey, value]],
  )

  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, next: string) => void data.set(key, next),
  }
}

describe('library tab persistence', () => {
  it('finds the tab that owns a selection, and the first tab for anything else', () => {
    expect(getLibraryTabForContentId(hadithId).id).toBe('hadith')
    expect(getLibraryTabForContentId(verseId).id).toBe('quran')
    expect(getLibraryTabForContentId('dua:kumayl').id).toBe('quran')
  })

  it('opens the tab that owns the selection when nothing is stored', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContentId: hadithId,
        storage: storageWith(null),
      }),
    ).toBe('hadith')
    expect(
      resolveInitialLibraryTabId({ selectedContentId: hadithId, storage: null }),
    ).toBe('hadith')
  })

  it('prefers the tab the operator last used', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContentId: hadithId,
        storage: storageWith('quran'),
      }),
    ).toBe('quran')
    expect(
      resolveInitialLibraryTabId({
        selectedContentId: verseId,
        storage: storageWith('more'),
      }),
    ).toBe('more')
  })

  it('falls back safely for an id that no longer exists or a store that throws', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContentId: hadithId,
        storage: storageWith('gone'),
      }),
    ).toBe('hadith')
    expect(
      resolveInitialLibraryTabId({
        selectedContentId: verseId,
        storage: {
          getItem: () => {
            throw new Error('blocked')
          },
          setItem: () => undefined,
        },
      }),
    ).toBe('quran')
  })

  it('remembers a tab, and a failing store does not break switching', () => {
    const storage = storageWith(null)

    storeLibraryTabId(storage, 'hadith')
    expect(storage.data.get(libraryTabStorageKey)).toBe('hadith')
    expect(() =>
      storeLibraryTabId(
        {
          getItem: () => null,
          setItem: () => {
            throw new Error('full')
          },
        },
        'more',
      ),
    ).not.toThrow()
  })
})
