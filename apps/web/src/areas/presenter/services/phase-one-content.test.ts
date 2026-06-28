import { afterEach, describe, expect, it } from 'vitest'

import {
  createPhaseOneContentItemsFromQuranData,
  createPhaseOneQuranLibraryFromItems,
  getPhaseOneContentItem,
  loadPhaseOneContentItems,
  phaseOneContentDataUrl,
  resetPhaseOneContentItemsCache,
  searchPhaseOneContent,
} from './phase-one-content'

const fullQuranData: unknown = {
  chapters: [
    {
      number: 2,
      nameArabic: 'البقرة',
      nameTransliteration: 'Al-Baqarah',
      nameEnglish: 'The Cow',
      totalVerses: 286,
    },
  ],
  verses: [
    {
      verseKey: '2:255',
      surahNumber: 2,
      ayahNumber: 255,
      overallVerseNumber: 262,
      arabicText: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
      qaraiText: 'Allah - there is no god except Him, the Living, the All-sustainer.',
    },
    ...Array.from({ length: 30 }, (_, index) => ({
      verseKey: `2:${index + 1}`,
      surahNumber: 2,
      ayahNumber: index + 1,
      overallVerseNumber: index + 1,
      arabicText: `آية ${index + 1}`,
      qaraiText: `Allah test verse ${index + 1}`,
    })),
  ],
}

const fullQuranContentItems = createPhaseOneContentItemsFromQuranData(fullQuranData)

afterEach(() => {
  resetPhaseOneContentItemsCache()
})

describe('phase one presenter content', () => {
  it('finds fallback Quran content by reference and translation text', () => {
    const referenceResults = searchPhaseOneContent('17:80')

    expect(referenceResults[0]?.item.id).toBe('quran:17:80')
    expect(referenceResults[0]?.matchedFields).toContain('title')

    expect(searchPhaseOneContent('worthy entrance')).toMatchObject([
      {
        item: { id: 'quran:17:80' },
        matchedFields: ['segment'],
      },
    ])
  })

  it('searches loaded Quran content, not only fixture verses', () => {
    expect(searchPhaseOneContent('2:255', fullQuranContentItems)).toMatchObject([
      {
        item: {
          id: 'quran:2:255',
          title: 'Al-Baqarah 2:255',
        },
      },
    ])
  })

  it('keeps broad searches bounded for operator usability', () => {
    expect(searchPhaseOneContent('Allah', fullQuranContentItems)).toHaveLength(25)
  })

  it('loads full Quran content through an injectable fetcher', async () => {
    resetPhaseOneContentItemsCache()

    const items = await loadPhaseOneContentItems((url) => {
      expect(url).toBe(phaseOneContentDataUrl)

      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(fullQuranData),
      })
    })

    expect(items).toHaveLength(31)
    expect(searchPhaseOneContent('2:255', items)).toMatchObject([
      {
        item: { id: 'quran:2:255' },
      },
    ])
  })

  it('resolves content by persisted queue id', () => {
    expect(getPhaseOneContentItem('quran:17:80')).toMatchObject({
      kind: 'quran_verse',
      title: 'Al-Isra 17:80',
    })
    expect(getPhaseOneContentItem('quran:99:99')).toBeNull()
  })

  it('creates virtual Bismillah content without a fake verse reference', () => {
    const library = createPhaseOneQuranLibraryFromItems(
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

    expect(getPhaseOneContentItem('quran:bismillah:36', library)).toMatchObject({
      title: 'Surah Yasin',
      source: {
        sourceKind: 'quran',
        label: 'Surah Yasin (36)',
        workLabel: 'Surah Yasin',
        workSecondaryLabel: '(36) Ya Sin',
      },
    })
    expect(
      getPhaseOneContentItem('quran:bismillah:36', library)?.source.referenceLabel,
    ).toBeUndefined()
  })
})
