import { describe, expect, it } from 'vitest'

import { validateCorpusWork } from '@wilayah/domain'

import { createAlKafiHadithFixture } from './al-kafi-fixture'
import { createZiyaratAshuraFixture } from './ziyarat-ashura-fixture'

describe('corpus fixture adapters', () => {
  it('normalizes Ziyarat Ashura with source, translation, and transliteration layers', () => {
    const item = createZiyaratAshuraFixture()

    expect(item).toMatchObject({
      id: 'ziyarat:ashura:passage:opening-salams',
      work: {
        id: 'ziyarat:ashura',
        kind: 'ziyarat',
        source: {
          sourceKind: 'duas_org',
          citationLabel: 'Ziyarat Ashura of Imam Hussain (as), Duas.org',
        },
      },
      passage: {
        kind: 'ziyarat_line_group',
        referenceLabel: 'Opening salutations',
      },
    })
    expect(item.passage.lines.map((line) => line.role)).toEqual(['source', 'source'])
    expect(item.passage.lines.map((line) => line.language)).toEqual(['ar', 'ar'])
    expect(item.passage.translations.map((translation) => translation.id)).toEqual([
      'ziyarat:ashura:passage:opening-salams:translation-layer:en-duas-org',
      'ziyarat:ashura:passage:opening-salams:transliteration-layer:duas-org',
    ])
  })

  it('keeps Ziyarat Ashura instructions as work metadata by default', () => {
    const item = createZiyaratAshuraFixture()

    expect(item.work.info?.instructions?.map((line) => line.role)).toEqual([
      'instruction',
    ])
    expect(item.passage.lines.some((line) => line.role === 'instruction')).toBe(false)
  })

  it('normalizes Al-Kafi hierarchy and Thaqalayn provenance', () => {
    const item = createAlKafiHadithFixture()

    expect(item).toMatchObject({
      id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
      work: {
        id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1',
        kind: 'hadith',
        source: {
          sourceKind: 'thaqalayn',
          translator: 'Muhammad Sarwar',
        },
      },
      passage: {
        kind: 'hadith',
        referenceLabel: 'Hadith 1, Book 2, Chapter 1',
      },
    })
    expect(item.work.hierarchy?.map((node) => node.kind)).toEqual([
      'collection',
      'volume',
      'book',
      'chapter',
    ])
    expect(item.passage.hierarchy?.map((node) => node.kind)).toEqual([
      'collection',
      'volume',
      'book',
      'chapter',
      'passage',
    ])
  })

  it('validates non-Quran religious fixtures without Quran-specific assumptions', () => {
    const ziyarat = createZiyaratAshuraFixture()
    const hadith = createAlKafiHadithFixture()

    expect(validateCorpusWork(ziyarat.work).valid).toBe(true)
    expect(validateCorpusWork(hadith.work).valid).toBe(true)
    expect(ziyarat.passage.lines[0]?.id.startsWith('quran:')).toBe(false)
    expect(hadith.passage.translations[0]?.lines[0]?.role).toBe('translation')
  })
})
