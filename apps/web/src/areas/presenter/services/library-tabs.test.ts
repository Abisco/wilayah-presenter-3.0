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
    expect(getLibraryTabForShortcut(3)?.id).toBe('duas')
    expect(getLibraryTabForShortcut(4)?.id).toBe('notices')
    expect(getLibraryTabForShortcut(5)?.id).toBe('recitations')
    expect(getLibraryTabForShortcut(6)).toBeNull()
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

  it('puts Recitations after the other tabs, so it never takes a shortcut from one', () => {
    const recitations = libraryTabs.find((tab) => tab.id === 'recitations')

    expect(recitations?.shortcut).toBe(libraryTabs.length)
    expect(getLibraryTabForShortcut(libraryTabs.length)?.id).toBe('recitations')
    expect(getLibraryTab('recitations').lookup.browse.kind).toBe('recitations')
  })

  it('searches created sets only, never other local content', () => {
    const { search } = getLibraryTab('recitations').lookup

    expect(search.searchLocal).toBe(true)
    expect(search.searchQuran).toBe(false)
    expect(search.kinds).toEqual({ only: ['noha', 'matam', 'marshiya', 'qasida'] })
  })

  it('scopes every tab to its own source', () => {
    expect(getLibraryTab('quran').lookup.scope).toBe('quran')
    expect(getLibraryTab('hadith').lookup.scope).toBe('hadith')
    expect(getLibraryTab('hadith').lookup.browse.kind).toBe('sequence')
    expect(getLibraryTab('duas').lookup.scope).toBe('duas')
    expect(getLibraryTab('duas').lookup.browse.kind).toBe('sequence')
    expect(getLibraryTab('notices').lookup.scope).toBe('notices')
    expect(getLibraryTab('notices').lookup.browse.kind).toBe('notices')
  })

  it('has no tab for the removed More scope and gives no two tabs the same scope', () => {
    expect(libraryTabs.map((tab) => tab.id)).toEqual([
      'quran',
      'hadith',
      'duas',
      'notices',
      'recitations',
    ])
    expect(new Set(libraryTabs.map((tab) => tab.lookup.scope)).size).toBe(
      libraryTabs.length,
    )
  })

  it('never lets two tabs own the same id prefix', () => {
    const prefixes = libraryTabs.flatMap((tab) => tab.lookup.idPrefixes)

    expect(new Set(prefixes).size).toBe(prefixes.length)
  })

  it('opens the Duas list at the one work the console bundles, and says so when a search finds nothing', () => {
    const { browse, emptySearchHint, searchPlaceholder } = getLibraryTab('duas').lookup

    expect(browse).toMatchObject({ startContentId: 'ziyarat:ashura:passage:001' })
    expect(emptySearchHint).toContain('Ziyarat Ashura')
    expect(searchPlaceholder).not.toMatch(/kumayl/i)
  })

  it('points non-Quran tabs at the Quran for a reference, and the Quran tab not at itself', () => {
    expect(getLibraryTab('quran').lookup.quranReferenceHint).toBe(false)
    expect(getLibraryTab('hadith').lookup.quranReferenceHint).toBe(true)
    expect(getLibraryTab('duas').lookup.quranReferenceHint).toBe(true)
    expect(getLibraryTab('notices').lookup.quranReferenceHint).toBe(true)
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
