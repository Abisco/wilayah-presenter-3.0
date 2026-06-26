import { describe, expect, it } from 'vitest'

import { guestCorpusAccess } from '@wilayah/domain'

import { createQuranCorpusRepository } from './quran-corpus-repository'
import {
  createAlKafiHadithFixture,
  createAlKafiKnowledgeChapterFixtures,
  createDuaKumaylFixtures,
  createReviewedDuaZiyaratFixtures,
  createZiyaratAshuraFixture,
  createZiyaratAshuraFixtures,
} from './fixtures'
import {
  createCompositeCorpusRepository,
  createInMemoryCorpusRepository,
  rankCorpusSearchResults,
} from './corpus-search'

const reviewAccess = {
  ...guestCorpusAccess,
  includeDrafts: true,
}

const reviewFixtureItems = [
  ...createZiyaratAshuraFixtures(),
  ...createAlKafiKnowledgeChapterFixtures(),
]

describe('unified corpus search', () => {
  it('searches Quran, ziyarat, and hadith through one composite repository', async () => {
    const repository = createCompositeCorpusRepository({
      repositories: [
        createQuranCorpusRepository(),
        createInMemoryCorpusRepository({
          items: reviewFixtureItems,
        }),
      ],
    })

    await expect(
      repository.search({ term: 'worthy entrance' }, reviewAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'quran:17:80',
          work: { kind: 'quran' },
        },
        matchedFields: ['translation'],
      },
    ])
    const ziyaratResults = await repository.search({ term: 'Abdullah' }, reviewAccess)

    expect(ziyaratResults[0]).toMatchObject({
      item: {
        id: 'ziyarat:ashura:passage:002',
        work: { kind: 'ziyarat' },
      },
      matchedFields: ['translation'],
    })
    const hadithResults = await repository.search(
      { term: 'Seeking knowledge' },
      reviewAccess,
    )

    expect(hadithResults[0]).toMatchObject({
      item: {
        id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
        work: { kind: 'hadith' },
      },
      matchedFields: ['translation'],
    })
  })

  it('searches deep Ziyarat instructions and later chapter hadiths', async () => {
    const repository = createInMemoryCorpusRepository({
      items: reviewFixtureItems,
    })

    await expect(
      repository.search({ term: 'prostrate yourself' }, reviewAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'ziyarat:ashura:passage:133',
          work: { kind: 'ziyarat' },
        },
        matchedFields: ['source_text'],
      },
    ])
    await expect(
      repository.search({ term: 'whip on their heads' }, reviewAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:8',
          work: { kind: 'hadith' },
        },
        matchedFields: ['translation'],
      },
    ])
  })

  it('filters visibility before matching so hidden content cannot leak', async () => {
    const repository = createInMemoryCorpusRepository({
      items: [createZiyaratAshuraFixture()],
    })

    await expect(
      repository.search({ term: 'Aba-Abdullah' }, guestCorpusAccess),
    ).resolves.toEqual([])
    await expect(
      repository.search({ term: 'Aba-Abdullah' }, reviewAccess),
    ).resolves.toHaveLength(1)
  })

  it('keeps review-pending Dua Kumayl out of guest search until reviewed', async () => {
    const repository = createInMemoryCorpusRepository({
      items: createDuaKumaylFixtures(),
    })

    await expect(
      repository.search({ term: 'dominatest' }, guestCorpusAccess),
    ).resolves.toEqual([])
    await expect(
      repository.search({ term: 'dominatest' }, reviewAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'dua:kumayl:passage:002',
          work: { kind: 'dua', title: 'Dua Kumayl' },
        },
        matchedFields: ['translation'],
      },
    ])
  })

  it('keeps the reviewed dua and ziyarat pack hidden from guest search until reviewed', async () => {
    const repository = createInMemoryCorpusRepository({
      items: createReviewedDuaZiyaratFixtures(),
    })

    await expect(
      repository.search({ term: '12th Imam Dua' }, guestCorpusAccess),
    ).resolves.toEqual([])
    const twelfthImamResults = await repository.search(
      { term: '12th Imam Dua' },
      reviewAccess,
    )
    const tawassulResults = await repository.search({ term: 'Tawassul' }, reviewAccess)

    expect(twelfthImamResults[0]).toMatchObject({
      item: {
        id: 'dua:twelfth-imam:passage:001',
        work: { title: '12th Imam Dua' },
      },
      matchedFields: ['title'],
    })
    expect(tawassulResults[0]).toMatchObject({
      item: {
        id: 'dua:tawassul:passage:001',
        work: { title: 'Dua Tawassul' },
      },
    })
    expect(tawassulResults[0]?.matchedFields).toContain('title')
  })

  it('matches transliteration, tags, source labels, and references', async () => {
    const repository = createInMemoryCorpusRepository({
      items: [createZiyaratAshuraFixture(), createAlKafiHadithFixture()],
    })

    await expect(
      repository.search({ term: 'alssalamu' }, reviewAccess),
    ).resolves.toMatchObject([{ matchedFields: ['transliteration'] }])
    const ashuraResults = await repository.search({ term: 'Ashura' }, reviewAccess)
    const hadithResults = await repository.search({ term: 'Hadith 1' }, reviewAccess)

    expect(ashuraResults[0]?.matchedFields).toEqual(
      expect.arrayContaining(['title', 'tag']),
    )
    expect(hadithResults[0]?.matchedFields).toEqual(expect.arrayContaining(['reference']))
    await expect(
      repository.search({ term: 'Duas.org' }, reviewAccess),
    ).resolves.toMatchObject([{ matchedFields: ['source'] }])
  })

  it('matches query tokens out of order for operators typing fragments', async () => {
    const repository = createInMemoryCorpusRepository({
      items: reviewFixtureItems,
    })

    await expect(
      repository.search({ term: 'yourself prostrate' }, reviewAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'ziyarat:ashura:passage:133',
        },
        matchedFields: ['source_text'],
      },
    ])
  })

  it('honors source and work filters', async () => {
    const repository = createInMemoryCorpusRepository({
      items: reviewFixtureItems,
    })

    await expect(
      repository.search({ term: 'knowledge', sourceKinds: ['duas_org'] }, reviewAccess),
    ).resolves.toEqual([])
    await expect(
      repository.search({ term: 'knowledge', workKinds: ['hadith'] }, reviewAccess),
    ).resolves.toHaveLength(9)
  })

  it('uses configurable kind ranking after repositories return matches', async () => {
    const quranItem = await createQuranCorpusRepository().getItem(
      'quran:1:1',
      reviewAccess,
    )
    const repository = createInMemoryCorpusRepository({
      items: [quranItem!, createZiyaratAshuraFixture(), createAlKafiHadithFixture()],
    })
    const results = await repository.search({ term: 'Allah' }, reviewAccess)

    expect([...new Set(results.map((result) => result.item.work.kind))]).toEqual([
      'quran',
      'ziyarat',
      'hadith',
    ])

    const rerankedKinds = rankCorpusSearchResults(results, {
      workKindOrder: ['hadith', 'ziyarat', 'quran'],
    }).map((result) => result.item.work.kind)

    expect([...new Set(rerankedKinds)]).toEqual(['hadith', 'ziyarat', 'quran'])
  })

  it('uses field weights before kind ranking', () => {
    const rankedKinds = rankCorpusSearchResults([
      {
        item: createZiyaratAshuraFixture(),
        matchedFields: ['translation'],
      },
      {
        item: createAlKafiHadithFixture(),
        matchedFields: ['title'],
      },
    ]).map((result) => result.item.work.kind)

    expect(rankedKinds).toEqual(['hadith', 'ziyarat'])
  })

  it('returns items, works, passages, and sources from the matching child repository', async () => {
    const repository = createCompositeCorpusRepository({
      repositories: [
        createQuranCorpusRepository(),
        createInMemoryCorpusRepository({
          items: [createZiyaratAshuraFixture()],
        }),
      ],
    })

    await expect(repository.getItem('quran:17:80', reviewAccess)).resolves.toMatchObject({
      id: 'quran:17:80',
    })
    await expect(
      repository.getWork('ziyarat:ashura', reviewAccess),
    ).resolves.toMatchObject({
      title: 'Ziyarat Ashura',
    })
    await expect(
      repository.getPassage('ziyarat:ashura:passage:opening-salams', reviewAccess),
    ).resolves.toMatchObject({
      referenceLabel: 'Opening salutations',
    })
    await expect(repository.listSources(reviewAccess)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'quran:arabic' }),
        expect.objectContaining({ sourceKind: 'duas_org' }),
      ]),
    )
  })
})
