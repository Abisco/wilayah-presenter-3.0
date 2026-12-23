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
    expect(getLibraryTabForContentId('dua:kumayl:passage:003').id).toBe('duas')
    expect(getLibraryTabForContentId('ziyarat:ashura:passage:001').id).toBe('duas')
    expect(getLibraryTabForContentId('announcement:20261201:abc123').id).toBe('notices')
    expect(getLibraryTabForContentId('custom_text:20261201:abc123').id).toBe('notices')
    expect(getLibraryTabForContentId('lecture_note:20261201:abc123').id).toBe('notices')
    expect(getLibraryTabForContentId('temporary:announcement:7f3a').id).toBe('notices')
    expect(getLibraryTabForContentId('something:else').id).toBe('quran')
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
        storage: storageWith('notices'),
      }),
    ).toBe('notices')
  })

  it('falls back to the selection for the removed More tab', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContentId: 'ziyarat:ashura:passage:004',
        storage: storageWith('more'),
      }),
    ).toBe('duas')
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
        'notices',
      ),
    ).not.toThrow()
  })
})
