import { describe, expect, it } from 'vitest'

import {
  createReviewPresenterCorpusLibrary,
  createPresenterCorpusLibrary,
  getPresenterCorpusContentItem,
  listPresenterCorpusSources,
  searchPresenterCorpusContent,
} from './presenter-corpus-library'
import { createQueueEntryFromContent } from './presenter-state'

const reviewLibrary = createReviewPresenterCorpusLibrary()

describe('presenter corpus library', () => {
  it('searches Quran through the presenter corpus boundary', async () => {
    await expect(
      searchPresenterCorpusContent({ term: 'worthy entrance' }, reviewLibrary),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'quran:17:80',
          kind: 'quran_verse',
          title: 'Al-Isra 17:80',
        },
        matchedFields: ['segment'],
      },
    ])
  })

  it('searches review-local Ziyarat and Hadith fixtures through the same API', async () => {
    const ziyaratResults = await searchPresenterCorpusContent(
      { term: 'Abdullah' },
      reviewLibrary,
    )

    expect(ziyaratResults[0]).toMatchObject({
      item: {
        id: 'ziyarat:ashura:passage:002',
        kind: 'ziyarat',
        title: 'Ziyarat Ashura - Line 2',
      },
      matchedFields: ['segment'],
    })
    const hadithResults = await searchPresenterCorpusContent(
      { term: 'Seeking knowledge' },
      reviewLibrary,
    )

    expect(hadithResults[0]).toMatchObject({
      item: {
        id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:1',
        kind: 'hadith',
        title: 'Al-Kafi - Hadith 1, Book 2, Chapter 1',
      },
      matchedFields: ['segment'],
    })
  })

  it('searches ordered Ziyarat instructions and later Al-Kafi chapter hadiths', async () => {
    await expect(
      searchPresenterCorpusContent({ term: 'prostrate yourself' }, reviewLibrary),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'ziyarat:ashura:passage:133',
          kind: 'ziyarat',
          title: 'Ziyarat Ashura - Instruction 133',
        },
        matchedFields: ['segment'],
      },
    ])
    await expect(
      searchPresenterCorpusContent({ term: 'whip on their heads' }, reviewLibrary),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'hadith:thaqalayn:al-kafi:volume:1:book:2:chapter:1:hadith:8',
          kind: 'hadith',
          title: 'Al-Kafi - Hadith 8, Book 2, Chapter 1',
        },
        matchedFields: ['segment'],
      },
    ])
  })

  it('keeps review-pending fixture content hidden from default guest access', async () => {
    await expect(searchPresenterCorpusContent({ term: 'Aba-Abdullah' })).resolves.toEqual(
      [],
    )
    await expect(
      getPresenterCorpusContentItem('ziyarat:ashura:passage:opening-salams'),
    ).resolves.toBeNull()
  })

  it('keeps the production default library scoped to Quran sources', async () => {
    const defaultLibrary = createPresenterCorpusLibrary()

    await expect(listPresenterCorpusSources(defaultLibrary)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'quran:arabic',
          sourceKind: 'quran',
        }),
      ]),
    )
    await expect(listPresenterCorpusSources(defaultLibrary)).resolves.not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sourceKind: 'duas_org' }),
        expect.objectContaining({ sourceKind: 'thaqalayn' }),
      ]),
    )
  })

  it('returns presenter content that can become a mixed playlist entry', async () => {
    const content = await getPresenterCorpusContentItem(
      'ziyarat:ashura:passage:002',
      reviewLibrary,
    )

    expect(content).not.toBeNull()

    const queueEntry = createQueueEntryFromContent(content!)

    expect(queueEntry).toMatchObject({
      id: 'queue:ziyarat:ashura:passage:002',
      contentId: 'ziyarat:ashura:passage:002',
      contentKind: 'ziyarat',
      title: 'Ziyarat Ashura - Line 2',
      sourceLabel: 'Ziyarat Ashura of Imam Hussain (as), Duas.org',
    })
  })

  it('lists visible source summaries for the active access context', async () => {
    await expect(listPresenterCorpusSources(reviewLibrary)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'quran:arabic',
          sourceKind: 'quran',
        }),
        expect.objectContaining({
          sourceKind: 'duas_org',
          name: 'Duas.org',
        }),
        expect.objectContaining({
          sourceKind: 'thaqalayn',
          name: 'Thaqalayn',
        }),
      ]),
    )
  })
})
