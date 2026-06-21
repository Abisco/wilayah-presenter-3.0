import { describe, expect, it } from 'vitest'

import { validateCorpusWork } from '@wilayah/domain'

import {
  createAlKafiHadithFixture,
  createAlKafiKnowledgeChapterFixtures,
} from './al-kafi-fixture'
import {
  createZiyaratAshuraFixture,
  createZiyaratAshuraFixtures,
} from './ziyarat-ashura-fixture'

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

  it('imports all Ziyarat Ashura passages with ordered instructions', () => {
    const items = createZiyaratAshuraFixtures()
    const instructionItems = items.filter(
      (item) => item.passage.lines[0]?.role === 'instruction',
    )

    expect(items).toHaveLength(140)
    expect(items[0]).toMatchObject({
      id: 'ziyarat:ashura:passage:001',
      passage: {
        referenceLabel: 'Line 1',
        sortKey: '001',
      },
    })
    expect(items.at(-1)).toMatchObject({
      id: 'ziyarat:ashura:passage:140',
      passage: {
        referenceLabel: 'Line 140',
        sortKey: '140',
      },
    })
    expect(instructionItems).toHaveLength(4)
    expect(instructionItems.map((item) => item.passage.sortKey)).toEqual([
      '107',
      '114',
      '124',
      '133',
    ])
    expect(instructionItems[3]?.passage).toMatchObject({
      referenceLabel: 'Instruction 133',
      translations: [],
      presentation: {
        groupLabel: 'Instruction',
      },
    })
  })

  it('imports the full Al-Kafi knowledge chapter as ordered hadith passages', () => {
    const items = createAlKafiKnowledgeChapterFixtures()

    expect(items).toHaveLength(9)
    expect(items.map((item) => item.passage.sortKey)).toEqual([
      '001:002:001:001',
      '001:002:001:002',
      '001:002:001:003',
      '001:002:001:004',
      '001:002:001:005',
      '001:002:001:006',
      '001:002:001:007',
      '001:002:001:008',
      '001:002:001:009',
    ])
    expect(items[7]).toMatchObject({
      id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:8',
      passage: {
        referenceLabel: 'Hadith 8, Book 2, Chapter 1',
      },
    })
    expect(items[7]?.passage.translations[0]?.source).toMatchObject({
      url: 'https://thaqalayn.net/hadith/1/2/1/8',
      translator: 'Muhammad Sarwar',
    })
  })

  it('marks Al-Kafi hadith attribution and body segments during import', () => {
    const items = createAlKafiKnowledgeChapterFixtures()
    const firstHadith = items[0]!

    expect(
      firstHadith.passage.lines.map((line) => ({
        role: line.role,
        semanticRole: line.semanticRole,
      })),
    ).toEqual([
      { role: 'source', semanticRole: 'hadith_attribution' },
      { role: 'source', semanticRole: 'hadith_body' },
    ])
    expect(
      firstHadith.passage.translations[0]?.lines.map((line) => ({
        role: line.role,
        semanticRole: line.semanticRole,
      })),
    ).toEqual([
      { role: 'translation', semanticRole: 'hadith_attribution' },
      { role: 'translation', semanticRole: 'hadith_body' },
    ])
    expect(firstHadith.passage.lines[1]?.text).toMatch(/^قَالَ رَسُولُ الله/)
    expect(firstHadith.passage.translations[0]?.lines[1]?.text).toMatch(
      /^The Messenger of Allah said/,
    )
    expect(firstHadith.passage.lines[1]?.semanticConfidence).toBeGreaterThanOrEqual(
      0.9,
    )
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
