import { describe, expect, it } from 'vitest'

import type { ContentItem } from '@wilayah/domain'

import { createPhaseOneQuranLibraryFromItems } from './phase-one-content'
import {
  rankPresenterSearchResults,
  searchLocalPresenterContent,
  searchPresenterContentLibrary,
} from './presenter-content-search'
import { createReviewPresenterCorpusLibrary } from './presenter-corpus-library'

const quran = createPhaseOneQuranLibraryFromItems(
  [],
  [
    {
      number: 36,
      nameArabic: 'يس',
      nameTransliteration: 'Ya-Sin',
      nameEnglish: 'Ya Sin',
      totalVerses: 83,
    },
  ],
)
const reviewCorpusOnlyLibrary = createReviewPresenterCorpusLibrary({
  includeQuran: false,
})

describe('presenter content search', () => {
  it('keeps presenter Quran overrides ahead of corpus search', async () => {
    await expect(
      searchPresenterContentLibrary('Yasin', {
        quran,
        corpus: reviewCorpusOnlyLibrary,
      }),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'quran:bismillah:36',
          title: 'Surah Yasin',
        },
      },
    ])
  })

  it('keeps exact surah-number matches ahead of generic reference matches', async () => {
    const quranWithCompetingReference = createPhaseOneQuranLibraryFromItems(
      [
        createLocalItem({
          id: 'quran:7:136',
          kind: 'quran_verse',
          title: "Al-A'raf 7:136",
          text: 'So We took vengeance on them and drowned them in the sea.',
        }),
      ],
      quran.chapters,
    )

    const results = await searchPresenterContentLibrary('36', {
      quran: quranWithCompetingReference,
      corpus: reviewCorpusOnlyLibrary,
    })

    expect(results[0]).toMatchObject({
      item: {
        id: 'quran:bismillah:36',
        title: 'Surah Yasin',
      },
    })
  })

  it('searches non-Quran corpus sources through the presenter corpus library', async () => {
    await expect(
      searchPresenterContentLibrary('prostrate yourself', {
        quran,
        corpus: reviewCorpusOnlyLibrary,
      }),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'ziyarat:ashura:passage:133',
          title: 'Ziyarat Ashura - Instruction 133',
        },
      },
    ])
  })

  it('filters corpus sources by operator intent', async () => {
    await expect(
      searchPresenterContentLibrary(
        'prostrate yourself',
        {
          quran,
          corpus: reviewCorpusOnlyLibrary,
        },
        { filter: 'dua-ziyarat' },
      ),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'ziyarat:ashura:passage:133',
        },
      },
    ])

    await expect(
      searchPresenterContentLibrary(
        'prostrate yourself',
        {
          quran,
          corpus: reviewCorpusOnlyLibrary,
        },
        { filter: 'hadith' },
      ),
    ).resolves.toEqual([])
  })

  it('can search local created content without leaking it into Quran-only results', async () => {
    const localItem = createLocalItem({
      id: 'announcement:parking',
      kind: 'announcement',
      title: 'Parking notice',
      text: 'Mercedes CWWX 995 towing now.',
    })

    await expect(
      searchPresenterContentLibrary(
        'Mercedes towing',
        {
          quran,
          corpus: reviewCorpusOnlyLibrary,
          localItems: [localItem],
        },
        { filter: 'created' },
      ),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'announcement:parking',
        },
        matchedFields: ['segment'],
      },
    ])

    await expect(
      searchPresenterContentLibrary(
        'Mercedes towing',
        {
          quran,
          corpus: reviewCorpusOnlyLibrary,
          localItems: [localItem],
        },
        { filter: 'quran' },
      ),
    ).resolves.toEqual([])
  })

  it('matches local content when query words arrive out of order', () => {
    expect(
      searchLocalPresenterContent('towing Mercedes', [
        createLocalItem({
          id: 'announcement:parking',
          kind: 'announcement',
          title: 'Parking notice',
          text: 'Mercedes CWWX 995 towing now.',
        }),
      ]),
    ).toMatchObject([
      {
        item: {
          id: 'announcement:parking',
        },
      },
    ])
  })

  it('ranks title matches above segment-only matches when kind is equal', () => {
    const ranked = rankPresenterSearchResults([
      {
        item: createLocalItem({
          id: 'announcement:segment',
          kind: 'announcement',
          title: 'General notice',
          text: 'Please move forward.',
        }),
        matchedFields: ['segment'],
      },
      {
        item: createLocalItem({
          id: 'announcement:title',
          kind: 'announcement',
          title: 'Move forward',
          text: 'Please make room.',
        }),
        matchedFields: ['title'],
      },
    ])

    expect(ranked.map((result) => result.item.id)).toEqual([
      'announcement:title',
      'announcement:segment',
    ])
  })
})

function createLocalItem(input: {
  id: string
  kind: ContentItem['kind']
  title: string
  text: string
}): ContentItem {
  return {
    id: input.id,
    kind: input.kind,
    title: input.title,
    segments: [
      {
        id: `${input.id}:primary`,
        role: 'primary',
        text: input.text,
        language: 'en',
        direction: 'ltr',
      },
    ],
    source: {
      sourceKind: 'manual',
      label: 'Manual local entry',
      referenceLabel: 'Announcement',
    },
    tags: [],
    moderationState: 'private',
    createdAt: '2026-06-21T00:00:00.000Z',
    updatedAt: '2026-06-21T00:00:00.000Z',
  }
}
