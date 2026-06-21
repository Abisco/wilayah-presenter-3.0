import {
  createAlKafiHadithFixture,
  createAlKafiKnowledgeChapterFixtures,
  createQuranCorpusRepository,
  createZiyaratAshuraFixture,
  createZiyaratAshuraFixtures,
} from '@wilayah/data'
import { createCorpusId, guestCorpusAccess } from '@wilayah/domain'
import { buildPresentationFrame, defaultOutputLooks } from '@wilayah/presenter'
import { describe, expect, it } from 'vitest'

import {
  corpusItemToPresenterContentItem,
  corpusMatchedFieldsToPresenterMatchedFields,
  corpusSearchResultToPresenterSearchResult,
} from './corpus-presenter-adapter'

describe('corpus presenter adapter', () => {
  it('converts Ziyarat corpus passages into presenter content', () => {
    const fixture = createZiyaratAshuraFixture()
    const item = corpusItemToPresenterContentItem(
      {
        ...fixture,
        passage: {
          ...fixture.passage,
          lines: fixture.passage.lines.map((line, index) =>
            index === 0
              ? {
                  ...line,
                  emphasis: [
                    {
                      kind: 'highlight',
                      color: '#fff3b0',
                    },
                  ],
                }
              : line,
          ),
        },
      },
      {
        now: '2026-06-21T00:00:00.000Z',
      },
    )

    expect(item).toMatchObject({
      id: 'ziyarat:ashura:passage:opening-salams',
      kind: 'ziyarat',
      title: 'Ziyarat Ashura - Opening salutations',
      source: {
        sourceKind: 'duas_org',
        label: 'Ziyarat Ashura of Imam Hussain (as), Duas.org',
        referenceLabel: 'Opening salutations',
        workLabel: 'Ziyarat Ashura',
        workSecondaryLabel: 'Imam Hussain (as)',
        sourceDetailLabel: 'Duas.org',
      },
      moderationState: 'review_pending',
    })
    expect(item.segments.map((segment) => segment.role)).toEqual([
      'primary',
      'primary',
      'translation',
      'translation',
      'transliteration',
      'transliteration',
    ])
    expect(item.segments[0]?.style).toMatchObject({
      color: '#fff3b0',
      highlighted: true,
    })
  })

  it('keeps hadith source hierarchy and renders through the presenter package', () => {
    const item = corpusItemToPresenterContentItem(createAlKafiHadithFixture())
    const frame = buildPresentationFrame({
      content: item,
      look: defaultOutputLooks.full,
    })

    expect(item).toMatchObject({
      kind: 'hadith',
      title: 'Al-Kafi - Hadith 1, Book 2, Chapter 1',
      source: {
        sourceKind: 'thaqalayn',
        referenceLabel: 'Hadith 1, Book 2, Chapter 1',
        workLabel: 'Al-Kafi',
        sourceDetailLabel: 'Thaqalayn - Muhammad Sarwar',
        translator: 'Muhammad Sarwar',
      },
    })
    expect(frame.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'arabicLine' }),
        expect.objectContaining({ type: 'translationLine' }),
        expect.objectContaining({
          type: 'workIdentity',
          primaryLabel: 'Al-Kafi',
        }),
      ]),
    )
  })

  it('preserves hadith semantic attribution metadata for future display rules', () => {
    const fixture = createAlKafiKnowledgeChapterFixtures()[0]!
    const item = corpusItemToPresenterContentItem(fixture)

    expect(item.segments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'primary',
          semanticRole: 'hadith_attribution',
          semanticMethod: 'deterministic',
        }),
        expect.objectContaining({
          role: 'primary',
          semanticRole: 'hadith_body',
          semanticMethod: 'deterministic',
        }),
        expect.objectContaining({
          role: 'translation',
          semanticRole: 'hadith_attribution',
          semanticMethod: 'deterministic',
        }),
        expect.objectContaining({
          role: 'translation',
          semanticRole: 'hadith_body',
          semanticMethod: 'deterministic',
        }),
      ]),
    )
  })

  it('maps corpus note lines to presenter metadata segments', () => {
    const fixture = createZiyaratAshuraFixture()
    const item = corpusItemToPresenterContentItem({
      ...fixture,
      passage: {
        ...fixture.passage,
        lines: [
          ...fixture.passage.lines,
          {
            id: createCorpusId(
              'ziyarat:ashura:passage:opening-salams',
              'note',
              'operator',
            ),
            role: 'note',
            text: 'Operator note',
            language: 'en',
            direction: 'ltr',
          },
        ],
      },
    })

    expect(item.segments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'ziyarat:ashura:passage:opening-salams:note:operator',
          role: 'metadata',
          text: 'Operator note',
        }),
      ]),
    )
  })

  it('keeps ordered Ziyarat instructions presentable by default', () => {
    const instruction = createZiyaratAshuraFixtures().find(
      (item) => item.passage.referenceLabel === 'Instruction 133',
    )

    expect(instruction).toBeDefined()

    const item = corpusItemToPresenterContentItem(instruction!)
    const frame = buildPresentationFrame({
      content: item,
      look: defaultOutputLooks.full,
    })

    expect(item).toMatchObject({
      kind: 'ziyarat',
      title: 'Ziyarat Ashura - Instruction 133',
      segments: [
        {
          role: 'instruction',
          text: 'You may then prostrate yourself and say the following words :',
        },
      ],
    })
    expect(frame.blocks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: 'instruction',
          text: 'You may then prostrate yourself and say the following words :',
        }),
      ]),
    )
  })

  it('maps Quran corpus translation layers back to presenter Quran content', async () => {
    const repository = createQuranCorpusRepository()
    const item = await repository.getItem('quran:17:80', guestCorpusAccess)

    expect(item).not.toBeNull()

    const presenterItem = corpusItemToPresenterContentItem(item!, {
      now: '2026-06-21T00:00:00.000Z',
    })

    expect(presenterItem).toMatchObject({
      id: 'quran:17:80',
      kind: 'quran_verse',
      title: 'Al-Isra 17:80',
      source: {
        sourceKind: 'quran',
        referenceLabel: '17:80',
        workLabel: 'Al-Isra',
        workSecondaryLabel: '(17) The Night Journey',
      },
    })
    expect(presenterItem.segments.map((segment) => segment.role)).toEqual(
      expect.arrayContaining(['primary', 'translation']),
    )
    expect(new Set(presenterItem.tags.map((tag) => tag.id)).size).toBe(
      presenterItem.tags.length,
    )
  })

  it('collapses corpus search fields into existing presenter search buckets', () => {
    expect(
      corpusMatchedFieldsToPresenterMatchedFields([
        'title',
        'reference',
        'source_text',
        'translation',
        'transliteration',
        'tag',
        'source',
      ]),
    ).toEqual(['title', 'source', 'segment', 'tag'])
  })

  it('converts corpus search results without leaking corpus-only fields', () => {
    const result = corpusSearchResultToPresenterSearchResult({
      item: createZiyaratAshuraFixture(),
      matchedFields: ['source_text', 'translation'],
    })

    expect(result.item.kind).toBe('ziyarat')
    expect(result.matchedFields).toEqual(['segment'])
  })
})
