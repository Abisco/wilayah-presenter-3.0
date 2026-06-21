import { describe, expect, it } from 'vitest'

import { guestCorpusAccess } from '@wilayah/domain'

import { createQuranCorpusRepository } from './quran-corpus-repository'
import { createAlKafiHadithFixture, createZiyaratAshuraFixture } from './fixtures'
import {
  createCompositeCorpusRepository,
  createInMemoryCorpusRepository,
  rankCorpusSearchResults,
} from './corpus-search'

const reviewAccess = {
  ...guestCorpusAccess,
  includeDrafts: true,
}

describe('unified corpus search', () => {
  it('searches Quran, ziyarat, and hadith through one composite repository', async () => {
    const repository = createCompositeCorpusRepository({
      repositories: [
        createQuranCorpusRepository(),
        createInMemoryCorpusRepository({
          items: [createZiyaratAshuraFixture(), createAlKafiHadithFixture()],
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
    await expect(
      repository.search({ term: 'Aba-Abdullah' }, reviewAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'ziyarat:ashura:passage:opening-salams',
          work: { kind: 'ziyarat' },
        },
        matchedFields: ['translation'],
      },
    ])
    await expect(
      repository.search({ term: 'Seeking knowledge' }, reviewAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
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

  it('honors source and work filters', async () => {
    const repository = createInMemoryCorpusRepository({
      items: [createZiyaratAshuraFixture(), createAlKafiHadithFixture()],
    })

    await expect(
      repository.search({ term: 'knowledge', sourceKinds: ['duas_org'] }, reviewAccess),
    ).resolves.toEqual([])
    await expect(
      repository.search({ term: 'knowledge', workKinds: ['hadith'] }, reviewAccess),
    ).resolves.toHaveLength(1)
  })

  it('uses configurable kind ranking after repositories return matches', async () => {
    const repository = createCompositeCorpusRepository({
      repositories: [
        createQuranCorpusRepository(),
        createInMemoryCorpusRepository({
          items: [createZiyaratAshuraFixture(), createAlKafiHadithFixture()],
        }),
      ],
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
