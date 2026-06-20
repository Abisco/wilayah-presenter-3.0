import { describe, expect, it } from 'vitest'

import {
  createInMemoryQuranRepository,
  parseQuranVerseReference,
  quranVerseToContentItem,
} from './index'

describe('Quran repository', () => {
  it('parses verse references from operator search terms', () => {
    expect(parseQuranVerseReference('17:80')).toEqual({
      surahNumber: 17,
      ayahNumber: 80,
      verseKey: '17:80',
    })

    expect(parseQuranVerseReference('17.80')).toMatchObject({
      surahNumber: 17,
      ayahNumber: 80,
      verseKey: '17:80',
    })
    expect(parseQuranVerseReference('200:1')).toBeNull()
  })

  it('looks up verses by key', async () => {
    const repository = createInMemoryQuranRepository()

    await expect(repository.getVerse('17:80')).resolves.toMatchObject({
      reference: { verseKey: '17:80' },
      chapter: { nameTransliteration: 'Al-Isra' },
    })
    await expect(repository.getVerse('17:900')).resolves.toBeNull()
  })

  it('searches by reference, chapter name, and translation text', async () => {
    const repository = createInMemoryQuranRepository()

    await expect(repository.searchVerses({ term: '17:80' })).resolves.toMatchObject([
      {
        matchedFields: ['reference'],
        verse: { reference: { verseKey: '17:80' } },
      },
    ])

    await expect(repository.searchVerses({ term: 'Al-Isra' })).resolves.toMatchObject([
      {
        matchedFields: ['chapter'],
        verse: { reference: { verseKey: '17:80' } },
      },
    ])

    await expect(
      repository.searchVerses({ term: 'worthy entrance' }),
    ).resolves.toMatchObject([
      {
        matchedFields: ['translation'],
        verse: { reference: { verseKey: '17:80' } },
      },
    ])
  })

  it('keeps translation data resource-based instead of hardcoding Qarai', async () => {
    const repository = createInMemoryQuranRepository()
    const verse = await repository.getVerse('17:80')

    expect(verse?.translations.map((translation) => translation.resourceId)).toEqual([
      'en-qarai',
      'en-sample',
    ])
  })

  it('adapts a Quran verse into sourced presentation content', async () => {
    const repository = createInMemoryQuranRepository()
    const verse = await repository.getVerse('17:80')

    expect(verse).not.toBeNull()

    const content = quranVerseToContentItem(verse!, {
      translationResourceId: 'en-qarai',
      now: '2026-06-20T00:00:00.000Z',
    })

    expect(content).toMatchObject({
      id: 'quran:17:80',
      kind: 'quran_verse',
      title: 'Al-Isra 17:80',
      source: {
        sourceKind: 'quran',
        translator: "Ali Quli Qara'i",
      },
    })
    expect(content.segments.map((segment) => segment.role)).toEqual([
      'primary',
      'translation',
    ])
  })
})
