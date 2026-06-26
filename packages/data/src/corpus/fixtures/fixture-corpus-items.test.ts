import { describe, expect, it } from 'vitest'

import { validateCorpusWork } from '@wilayah/domain'
import { createCorpusImportReviewReport, validateDuasOrgV2Data } from '@wilayah/importers'
import type { DuasOrgV2Data, DuasOrgV2Segment } from '@wilayah/importers'

import {
  createAlKafiHadithFixture,
  createAlKafiKnowledgeChapterFixtures,
} from './al-kafi-fixture'
import { duasOrgDuaAhadSourceData } from './dua-ahad-source-data'
import { duasOrgDuaJawshanKabeerSourceData } from './dua-jawshan-kabeer-source-data'
import { duasOrgDuaKumaylSourceData } from './dua-kumayl-source-data'
import { duasOrgDuaMujeerSourceData } from './dua-mujeer-source-data'
import { duasOrgDuaNudbahSourceData } from './dua-nudbah-source-data'
import { duasOrgDuaTawassulSourceData } from './dua-tawassul-source-data'
import {
  createDuaAhadFixtures,
  createDuaJawshanKabeerFixtures,
  createDuaKumaylFixtures,
  createDuaMujeerFixtures,
  createDuaNudbaFixtures,
  createDuaTawassulFixtures,
  createReviewedDuaZiyaratFixtures,
  createTwelfthImamDuaFixtures,
  createZiyaratAleYasinFixtures,
  createZiyaratJamiahKabeeraFixtures,
  duasOrgKumaylSource,
} from './duas-org-v2-fixture'
import { duasOrgTwelfthImamDuaSourceData } from './twelfth-imam-dua-source-data'
import { duasOrgZiyaratAalEYasinSourceData } from './ziyarat-aal-e-yasin-source-data'
import { duasOrgZiyaratJamiaKabeeraSourceData } from './ziyarat-jamia-kabeera-source-data'
import {
  createZiyaratAshuraFixture,
  createZiyaratAshuraFixtures,
} from './ziyarat-ashura-fixture'

const reviewedDuasOrgSourceData: readonly (readonly [
  label: string,
  sourceData: DuasOrgV2Data,
  expectedCount: number,
])[] = [
  ['Dua Kumayl', duasOrgDuaKumaylSourceData, 249],
  ['Dua Tawassul', duasOrgDuaTawassulSourceData, 169],
  ['Dua Jawshan al-Kabeer', duasOrgDuaJawshanKabeerSourceData, 1299],
  ['Dua al-Nudba', duasOrgDuaNudbahSourceData, 363],
  ['Ziyarat Jamiah Kabeera', duasOrgZiyaratJamiaKabeeraSourceData, 412],
  ['Dua Mujeer', duasOrgDuaMujeerSourceData, 274],
  ['12th Imam Dua', duasOrgTwelfthImamDuaSourceData, 8],
  ['Ziyarat Ale Yasin', duasOrgZiyaratAalEYasinSourceData, 77],
  ['Dua Ahad', duasOrgDuaAhadSourceData, 81],
] as const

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
    expect(firstHadith.passage.lines[1]?.semanticConfidence).toBeGreaterThanOrEqual(0.9)
  })

  it('validates non-Quran religious fixtures without Quran-specific assumptions', () => {
    const ziyarat = createZiyaratAshuraFixture()
    const hadith = createAlKafiHadithFixture()

    expect(validateCorpusWork(ziyarat.work).valid).toBe(true)
    expect(validateCorpusWork(hadith.work).valid).toBe(true)
    expect(ziyarat.passage.lines[0]?.id.startsWith('quran:')).toBe(false)
    expect(hadith.passage.translations[0]?.lines[0]?.role).toBe('translation')
  })

  it('keeps reviewed Duas.org source data complete before corpus normalization', () => {
    for (const [label, sourceData, expectedCount] of reviewedDuasOrgSourceData) {
      const duaBlock = sourceData.duas.find((block) => block.type === 'dua')
      const segments: readonly DuasOrgV2Segment[] = duaBlock?.segments ?? []

      expect(validateDuasOrgV2Data(sourceData), label).toEqual([])
      expect(segments, label).toHaveLength(expectedCount)
      expect(
        segments.every(
          (segment) =>
            segment.type === 'instruction' ||
            (segment.arabic.trim().length > 0 &&
              segment.transliteration.trim().length > 0 &&
              segment.translation.trim().length > 0),
        ),
        label,
      ).toBe(true)
    }
  })

  it('imports full Dua Kumayl with source, license, translation, and order metadata', () => {
    const items = createDuaKumaylFixtures()

    expect(items).toHaveLength(249)
    expect(items[0]).toMatchObject({
      id: 'dua:kumayl:passage:001',
      work: {
        id: 'dua:kumayl',
        kind: 'dua',
        title: 'Dua Kumayl',
        source: {
          sourceKind: 'duas_org',
          citationLabel: 'Dua Kumayl, Duas.org',
          license: duasOrgKumaylSource.license,
          provenanceNote: duasOrgKumaylSource.provenanceNote,
          translator: 'Duas.org unattributed English translation',
        },
        moderationState: 'review_pending',
      },
      passage: {
        kind: 'dua_line_group',
        referenceLabel: 'Line 1',
        sortKey: '001',
      },
    })
    expect(items.at(-1)).toMatchObject({
      id: 'dua:kumayl:passage:249',
      passage: {
        referenceLabel: 'Line 249',
        sortKey: '249',
      },
    })
    expect(items.every((item) => validateCorpusWork(item.work).valid)).toBe(true)
    expect(
      items.every(
        (item) =>
          item.passage.lines.length === 1 &&
          item.passage.lines[0]?.language === 'ar' &&
          item.passage.translations.length === 2 &&
          item.passage.translations[0]?.language === 'en' &&
          item.passage.translations[1]?.lines[0]?.role === 'transliteration',
      ),
    ).toBe(true)
  })

  it('imports all reviewed requested duas and ziyarat with stable counts', () => {
    expect(createDuaKumaylFixtures()).toHaveLength(249)
    expect(createDuaTawassulFixtures()).toHaveLength(169)
    expect(createDuaJawshanKabeerFixtures()).toHaveLength(1299)
    expect(createDuaNudbaFixtures()).toHaveLength(363)
    expect(createZiyaratJamiahKabeeraFixtures()).toHaveLength(412)
    expect(createDuaMujeerFixtures()).toHaveLength(274)
    expect(createTwelfthImamDuaFixtures()).toHaveLength(8)
    expect(createZiyaratAleYasinFixtures()).toHaveLength(77)
    expect(createDuaAhadFixtures()).toHaveLength(81)

    const items = createReviewedDuaZiyaratFixtures()
    const titles = [...new Set(items.map((item) => item.work.title))]

    expect(items).toHaveLength(2932)
    expect(titles).toEqual([
      'Dua Kumayl',
      'Dua Tawassul',
      'Dua Jawshan al-Kabeer',
      'Dua al-Nudba',
      'Ziyarat Jamiah Kabeera',
      'Dua Mujeer',
      '12th Imam Dua',
      'Ziyarat Ale Yasin',
      'Dua Ahad',
    ])
    expect(items.every((item) => validateCorpusWork(item.work).valid)).toBe(true)
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length)
  })

  it('produces a clean review report for the Dua Kumayl import package', () => {
    const report = createCorpusImportReviewReport({
      sourceKind: 'duas_org',
      sourceName: 'Duas.org',
      importedAt: '2026-06-26T00:00:00.000Z',
      items: createDuaKumaylFixtures(),
    })

    expect(report).toMatchObject({
      valid: true,
      itemCount: 249,
      workCount: 1,
      passageCount: 249,
      contentKindCounts: { dua: 249 },
      moderationCounts: { review_pending: 249 },
      languageCounts: { ar: 498, en: 996 },
      duplicateIds: [],
      publicImportIssueCount: 0,
      publishableItemCount: 0,
      errors: [],
      warnings: [],
    })
  })

  it('produces a clean review report for the reviewed dua and ziyarat pack', () => {
    const report = createCorpusImportReviewReport({
      sourceKind: 'duas_org',
      sourceName: 'Duas.org',
      importedAt: '2026-06-26T00:00:00.000Z',
      items: createReviewedDuaZiyaratFixtures(),
    })

    expect(report).toMatchObject({
      valid: true,
      itemCount: 2932,
      workCount: 9,
      passageCount: 2932,
      contentKindCounts: { dua: 2443, ziyarat: 489 },
      moderationCounts: { review_pending: 2932 },
      languageCounts: { ar: 5763, en: 11425 },
      duplicateIds: [],
      publicImportIssueCount: 0,
      publishableItemCount: 0,
      errors: [],
      warnings: [],
    })
  })
})
