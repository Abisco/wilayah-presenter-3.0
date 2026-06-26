import { describe, expect, it } from 'vitest'

import { guestCorpusAccess } from '@wilayah/domain'

import {
  createAlKafiKnowledgeChapterFixtures,
  createDuaKumaylFixtures,
  createZiyaratAshuraFixtures,
} from './fixtures'
import {
  createCorpusApiSearchResponse,
  createCorpusApiSourcesResponse,
  serializeCorpusContentItem,
} from './corpus-api-contract'
import { createInMemoryCorpusRepository } from './corpus-search'

const reviewCorpusAccess = {
  ...guestCorpusAccess,
  includeDrafts: true,
}

describe('corpus API contract', () => {
  it('serializes content items without storage-specific details', () => {
    const item = serializeCorpusContentItem(createAlKafiKnowledgeChapterFixtures()[0]!)

    expect(item).toMatchObject({
      id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
      work: {
        id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1',
        kind: 'hadith',
        title:
          'Chapter on the necessity to seek knowledge and the recommendations to learn',
        source: {
          sourceKind: 'thaqalayn',
          name: 'Thaqalayn',
          citationLabel: 'Al-Kafi, Volume 1, Book 2, Chapter 1',
          url: 'https://thaqalayn.net/book/1',
          usage: 'review_required',
        },
      },
      passage: {
        referenceLabel: 'Hadith 1, Book 2, Chapter 1',
        sortKey: '001:002:001:001',
        translations: [
          expect.objectContaining({
            language: 'en',
            translator: 'Muhammad Sarwar',
          }),
        ],
      },
    })
    expect(item.passage.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          role: 'source',
          language: 'ar',
          direction: 'rtl',
          semanticRole: 'hadith_attribution',
        }),
        expect.objectContaining({
          role: 'source',
          language: 'ar',
          direction: 'rtl',
          semanticRole: 'hadith_body',
        }),
      ]),
    )
    expect(JSON.stringify(item)).not.toContain('database')
  })

  it('keeps search responses stable and bounded by the query', async () => {
    const repository = createInMemoryCorpusRepository({
      items: [
        ...createZiyaratAshuraFixtures(),
        ...createAlKafiKnowledgeChapterFixtures(),
      ],
    })
    const query = { term: 'prostrate yourself', limit: 1 }
    const results = await repository.search(query, reviewCorpusAccess)

    expect(createCorpusApiSearchResponse(query, results)).toMatchObject({
      query,
      results: [
        {
          matchedFields: ['source_text'],
          item: {
            id: 'ziyarat:ashura:passage:133',
            passage: {
              referenceLabel: 'Instruction 133',
              lines: [
                {
                  role: 'instruction',
                  text: 'You may then prostrate yourself and say the following words :',
                },
              ],
            },
          },
        },
      ],
    })
  })

  it('serializes source summaries for a future /sources response', async () => {
    const repository = createInMemoryCorpusRepository({
      items: createAlKafiKnowledgeChapterFixtures(),
    })
    const sources = await repository.listSources(reviewCorpusAccess)

    expect(createCorpusApiSourcesResponse(sources)).toEqual({
      sources: [
        expect.objectContaining({
          id: 'thaqalayn:Thaqalayn',
          sourceKind: 'thaqalayn',
          name: 'Thaqalayn',
        }),
      ],
    })
  })

  it('serializes source license and provenance metadata for corpus review', () => {
    const item = serializeCorpusContentItem(createDuaKumaylFixtures()[0]!)

    expect(item.work.source).toMatchObject({
      sourceKind: 'duas_org',
      name: 'Duas.org',
      license: 'No Copyright - Extend credit if using the content',
      translator: 'Duas.org unattributed English translation',
      usage: 'review_required',
    })
    expect(item.work.source.provenanceNote).toContain(
      'https://www.duas.org/data_v2/dua-kumayl.json',
    )
    expect(item.passage.translations[0]?.source).toMatchObject({
      license: 'No Copyright - Extend credit if using the content',
    })
    expect(item.passage.translations[0]?.source.provenanceNote).toContain(
      'usage notice verified',
    )
  })
})
