import { describe, expect, it } from 'vitest'

import { createPhaseOneQuranLibraryFromItems } from './phase-one-content'
import { searchPresenterContentLibrary } from './presenter-content-search'
import { createReviewPresenterCorpusLibrary } from './presenter-corpus-library'

const quran = createPhaseOneQuranLibraryFromItems([], [
  {
    number: 36,
    nameArabic: 'يس',
    nameTransliteration: 'Ya-Sin',
    nameEnglish: 'Ya Sin',
    totalVerses: 83,
  },
])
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
})
