import { describe, expect, it } from 'vitest'

import { getLibraryTab, getLibraryTabForShortcut, libraryTabs } from './library-tabs'
import { getLibraryTabKeyDigit } from './library-tab-keys'
import { looksLikeQuranReference } from './library-reference-hint'

describe('the library tab registry', () => {
  it('gives each of the first nine tabs the next digit and the rest none', () => {
    expect(libraryTabs.map((tab) => tab.shortcut)).toEqual(
      libraryTabs.map((_, index) => (index < 9 ? index + 1 : null)),
    )
    expect(new Set(libraryTabs.map((tab) => tab.id)).size).toBe(libraryTabs.length)
  })

  it('finds a tab by its digit and nothing for an unused one', () => {
    expect(getLibraryTabForShortcut(1)?.id).toBe('quran')
    expect(getLibraryTabForShortcut(2)?.id).toBe('hadith')
    expect(getLibraryTabForShortcut(9)).toBeNull()
  })

  it('stops at nine shortcuts however many tabs are registered', () => {
    const tabs = Array.from({ length: 11 }, (_, index) => ({
      ...libraryTabs[0]!,
      id: `tab-${index}` as never,
      shortcut: index < 9 ? index + 1 : null,
    }))

    expect(getLibraryTabForShortcut(9, tabs)?.id).toBe('tab-8')
    expect(getLibraryTabForShortcut(10, tabs)).toBeNull()
  })

  it('scopes every tab to its own source', () => {
    expect(getLibraryTab('quran').lookup.scope).toBe('quran')
    expect(getLibraryTab('hadith').lookup.scope).toBe('hadith')
    expect(getLibraryTab('hadith').lookup.browse.kind).toBe('sequence')
  })

  it('points non-Quran tabs at the Quran for a reference, and the Quran tab not at itself', () => {
    expect(getLibraryTab('quran').lookup.quranReferenceHint).toBe(false)
    expect(getLibraryTab('hadith').lookup.quranReferenceHint).toBe(true)
    expect(getLibraryTab('more').lookup.quranReferenceHint).toBe(true)
  })
})

describe('Alt+digit tab keys', () => {
  it('reads the physical key, so Option+1 on a Mac is a tab key although it types a symbol', () => {
    expect(getLibraryTabKeyDigit({ altKey: true, code: 'Digit1' })).toBe(1)
    expect(getLibraryTabKeyDigit({ altKey: true, code: 'Digit9' })).toBe(9)
  })

  it('is not a tab key without Alt, with other modifiers, or for other keys', () => {
    expect(getLibraryTabKeyDigit({ code: 'Digit1' })).toBeNull()
    expect(getLibraryTabKeyDigit({ altKey: true, code: 'Digit0' })).toBeNull()
    expect(getLibraryTabKeyDigit({ altKey: true, code: 'KeyQ' })).toBeNull()
    expect(getLibraryTabKeyDigit({ altKey: true, code: 'Numpad1' })).toBeNull()
    expect(
      getLibraryTabKeyDigit({ altKey: true, ctrlKey: true, code: 'Digit1' }),
    ).toBeNull()
    expect(
      getLibraryTabKeyDigit({ altKey: true, metaKey: true, code: 'Digit1' }),
    ).toBeNull()
    expect(
      getLibraryTabKeyDigit({ altKey: true, shiftKey: true, code: 'Digit1' }),
    ).toBeNull()
    expect(
      getLibraryTabKeyDigit({ altKey: true, code: 'Digit1', isComposing: true }),
    ).toBeNull()
    expect(
      getLibraryTabKeyDigit({ altKey: true, code: 'Digit1', keyCode: 229 }),
    ).toBeNull()
    expect(getLibraryTabKeyDigit({ altKey: true })).toBeNull()
  })
})

describe('the Quran reference hint', () => {
  it('fires for a verse reference however it is spaced', () => {
    expect(looksLikeQuranReference('2:255')).toBe(true)
    expect(looksLikeQuranReference(' 2 : 255 ')).toBe(true)
    expect(looksLikeQuranReference('36.1')).toBe(true)
  })

  it('stays quiet for words and a bare number', () => {
    expect(looksLikeQuranReference('kumayl')).toBe(false)
    expect(looksLikeQuranReference('2')).toBe(false)
    expect(looksLikeQuranReference('')).toBe(false)
    expect(looksLikeQuranReference('hadith 4')).toBe(false)
  })
})
