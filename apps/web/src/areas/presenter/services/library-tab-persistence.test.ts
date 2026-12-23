import { describe, expect, it } from 'vitest'

import {
  getLibraryTabForContent,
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
    expect(getLibraryTabForContent({ id: hadithId }).id).toBe('hadith')
    expect(getLibraryTabForContent({ id: verseId }).id).toBe('quran')
    expect(getLibraryTabForContent({ id: 'dua:kumayl:passage:003' }).id).toBe('duas')
    expect(getLibraryTabForContent({ id: 'ziyarat:ashura:passage:001' }).id).toBe('duas')
    expect(getLibraryTabForContent({ id: 'something:else' }).id).toBe('quran')
  })

  it('gives a saved notice to Notices by its kind, however its id looks', () => {
    const cloudId = '3f2b1c9e-6a1d-4b0e-9d52-0c7a1f6e8b44'

    for (const kind of ['announcement', 'custom_text', 'lecture_note']) {
      expect(getLibraryTabForContent({ id: cloudId, kind }).id).toBe('notices')
      expect(getLibraryTabForContent({ id: `temporary:${kind}:7f3a`, kind }).id).toBe(
        'notices',
      )
    }
    expect(getLibraryTabForContent({ id: cloudId }).id).toBe('quran')
    expect(getLibraryTabForContent({ id: verseId, kind: 'quran_verse' }).id).toBe('quran')
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: cloudId, kind: 'announcement' },
        storage: storageWith(null),
      }),
    ).toBe('notices')
  })

  it('gives a created set slide, local or cloud, to the Recitations tab', () => {
    expect(getLibraryTabForContent({ id: 'deck:lq3x:ab12cd:slide:03' }).id).toBe('recitations')
    expect(
      getLibraryTabForContent({ id: '0a0b0c0d-1111-4222-8333-444455556666:slide:01' }).id,
    ).toBe('recitations')
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: 'deck:lq3x:ab12cd:slide:03' },
        storage: null,
      }),
    ).toBe('recitations')
  })

  it('opens the tab that owns the selection when nothing is stored', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: hadithId },
        storage: storageWith(null),
      }),
    ).toBe('hadith')
    expect(
      resolveInitialLibraryTabId({ selectedContent: { id: hadithId }, storage: null }),
    ).toBe('hadith')
  })

  it('prefers the tab the operator last used', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: hadithId },
        storage: storageWith('quran'),
      }),
    ).toBe('quran')
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: verseId },
        storage: storageWith('notices'),
      }),
    ).toBe('notices')
  })

  it('falls back to the selection for the removed More tab', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: 'ziyarat:ashura:passage:004' },
        storage: storageWith('more'),
      }),
    ).toBe('duas')
  })

  it('falls back safely for an id that no longer exists or a store that throws', () => {
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: hadithId },
        storage: storageWith('gone'),
      }),
    ).toBe('hadith')
    expect(
      resolveInitialLibraryTabId({
        selectedContent: { id: verseId },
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
