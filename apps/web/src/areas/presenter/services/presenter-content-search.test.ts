import { describe, expect, it } from 'vitest'

import type { CorpusSearchQuery } from '@wilayah/data/browser'
import type { ContentItem } from '@wilayah/domain'

import { createPhaseOneQuranLibraryFromItems } from './phase-one-content'
import {
  isKindInSearchScope,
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
        { scope: 'dua-ziyarat' },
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
        { scope: 'hadith' },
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
        { scope: 'created' },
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
        { scope: 'quran' },
      ),
    ).resolves.toEqual([])
  })

  it('lists only duas and ziyarat for the duas scope and never local text', async () => {
    const localItem = createLocalItem({
      id: 'announcement:ashura-parking',
      kind: 'announcement',
      title: 'Ashura parking notice',
      text: 'Ashura attendees may park at the side gate.',
    })
    const results = await searchPresenterContentLibrary(
      'Ashura',
      { quran, corpus: reviewCorpusOnlyLibrary, localItems: [localItem] },
      { scope: 'duas' },
    )

    expect(results.length).toBeGreaterThan(0)
    expect(results.every((result) => result.item.kind === 'ziyarat')).toBe(true)
    expect(results.some((result) => result.item.id === localItem.id)).toBe(false)
  })

  it('finds only Ziyarat Ashura in the bundled corpus, so a Kumayl search is empty until the cloud answers', async () => {
    const bundled = await searchPresenterContentLibrary(
      'Kumayl',
      { quran, corpus: reviewCorpusOnlyLibrary },
      { scope: 'duas' },
    )
    const works = await searchPresenterContentLibrary(
      'Ziyarat',
      { quran, corpus: reviewCorpusOnlyLibrary },
      { scope: 'duas' },
    )

    expect(bundled).toEqual([])
    expect(new Set(works.map((result) => result.item.id.split(':passage:')[0]))).toEqual(
      new Set(['ziyarat:ashura']),
    )
  })

  it('never lists Quran verses or hadith for the duas scope, even from a cloud corpus', async () => {
    const cloudVerse = createLocalItem({
      id: 'cloud:quran:2:255',
      kind: 'quran_verse',
      title: 'Ayat al-Kursi',
      text: 'Kumayl in a verse',
    })
    const cloudHadith = createLocalItem({
      id: 'cloud:hadith:kumayl',
      kind: 'hadith',
      title: 'Hadith on Kumayl',
      text: 'Kumayl in a hadith',
    })
    const cloudDua = createLocalItem({
      id: 'dua:kumayl:passage:001',
      kind: 'dua',
      title: 'Dua Kumayl - Line 1',
      text: 'Kumayl',
    })
    const queries: CorpusSearchQuery[] = []
    const cloudCorpus = {
      ...reviewCorpusOnlyLibrary,
      searchContent: (query: CorpusSearchQuery) => {
        queries.push(query)

        return Promise.resolve([
          { item: cloudVerse, matchedFields: ['title'] as const },
          { item: cloudHadith, matchedFields: ['title'] as const },
          { item: cloudDua, matchedFields: ['title'] as const },
        ])
      },
    }
    const results = await searchPresenterContentLibrary(
      'Kumayl',
      { quran, corpus: cloudCorpus },
      { scope: 'duas' },
    )

    expect(results.map((result) => result.item.id)).toEqual(['dua:kumayl:passage:001'])
    // Asked for by work kind, so other works cannot take the 25 slots the filter runs after.
    expect(queries[0]?.workKinds).toEqual(['dua', 'ziyarat'])
  })

  it('lists only saved notices for the notices scope and never asks the corpus', async () => {
    const notice = createLocalItem({
      id: 'announcement:parking',
      kind: 'announcement',
      title: 'Parking notice',
      text: 'Ashura attendees may park at the side gate.',
    })
    const text = createLocalItem({
      id: 'custom_text:welcome',
      kind: 'custom_text',
      title: 'Welcome',
      text: 'Ashura majlis welcome.',
    })
    const deck = createLocalItem({
      id: 'saved_deck:ashura',
      kind: 'saved_deck',
      title: 'Ashura recitations',
      text: 'Ashura.',
    })
    const queries: CorpusSearchQuery[] = []
    const results = await searchPresenterContentLibrary(
      'Ashura',
      {
        quran,
        corpus: {
          ...reviewCorpusOnlyLibrary,
          searchContent: (query) => {
            queries.push(query)

            return reviewCorpusOnlyLibrary.searchContent(query)
          },
        },
        localItems: [notice, text, deck],
      },
      { scope: 'notices' },
    )

    expect(results.map((result) => result.item.id).sort()).toEqual([
      'announcement:parking',
      'custom_text:welcome',
    ])
    expect(queries).toEqual([])
  })

  it('never lists Quran verses or local text for the hadith scope', async () => {
    const localItem = createLocalItem({
      id: 'announcement:knowledge',
      kind: 'announcement',
      title: 'Knowledge night',
      text: 'Seeking knowledge is obligatory, so come early.',
    })
    const results = await searchPresenterContentLibrary(
      'knowledge',
      { quran, corpus: reviewCorpusOnlyLibrary, localItems: [localItem] },
      { scope: 'hadith' },
    )

    expect(results.length).toBeGreaterThan(0)
    expect(results.every((result) => result.item.kind === 'hadith')).toBe(true)
  })

  it('never lists a hadith for the quran scope, even when its text matches', async () => {
    const hadithWords = createLocalItem({
      id: 'cloud:hadith:ya-sin',
      kind: 'hadith',
      title: 'Hadith on Ya-Sin',
      text: 'Ya-Sin',
    })
    const results = await searchPresenterContentLibrary(
      'Ya-Sin',
      {
        quran,
        corpus: {
          ...reviewCorpusOnlyLibrary,
          searchContent: () =>
            Promise.resolve([{ item: hadithWords, matchedFields: ['title'] as const }]),
        },
      },
      { scope: 'quran' },
    )

    expect(results.some((result) => result.item.kind === 'hadith')).toBe(false)
  })

  it('keeps every scope to the kinds its tab lists', () => {
    expect(isKindInSearchScope('hadith', 'hadith')).toBe(true)
    expect(isKindInSearchScope('quran_verse', 'hadith')).toBe(false)
    expect(isKindInSearchScope('hadith', 'quran')).toBe(false)
    expect(isKindInSearchScope('quran_verse', 'quran')).toBe(true)
    expect(isKindInSearchScope('hadith', 'duas')).toBe(false)
    expect(isKindInSearchScope('quran_verse', 'duas')).toBe(false)
    expect(isKindInSearchScope('dua', 'duas')).toBe(true)
    expect(isKindInSearchScope('ziyarat', 'duas')).toBe(true)
    expect(isKindInSearchScope('announcement', 'duas')).toBe(false)
    expect(isKindInSearchScope('announcement', 'notices')).toBe(true)
    expect(isKindInSearchScope('custom_text', 'notices')).toBe(true)
    expect(isKindInSearchScope('lecture_note', 'notices')).toBe(true)
    expect(isKindInSearchScope('saved_deck', 'notices')).toBe(false)
    expect(isKindInSearchScope('dua', 'notices')).toBe(false)
    expect(isKindInSearchScope('hadith', 'all')).toBe(true)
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
