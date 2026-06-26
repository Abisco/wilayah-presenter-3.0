import { describe, expect, it } from 'vitest'

import { guestCorpusAccess } from '@wilayah/domain'

import { createQuranCorpusRepository } from './quran-corpus-repository'

describe('Quran corpus repository', () => {
  it('searches Quran references through the corpus contract', async () => {
    const repository = createQuranCorpusRepository()

    await expect(
      repository.search({ term: '17:80' }, guestCorpusAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'quran:17:80',
          work: {
            id: 'quran:17',
            kind: 'quran',
            title: 'Al-Isra',
            owner: { type: 'public' },
            moderationState: 'approved_public',
          },
          passage: {
            id: 'quran:17:80',
            kind: 'quran_verse',
            referenceLabel: '17:80',
          },
        },
        matchedFields: ['reference'],
      },
    ])
  })

  it('searches Quran text and maps Quran fields to corpus fields', async () => {
    const repository = createQuranCorpusRepository()

    await expect(
      repository.search({ term: 'worthy entrance' }, guestCorpusAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'quran:17:80',
        },
        matchedFields: ['translation'],
      },
    ])

    await expect(
      repository.search({ term: 'Al-Isra' }, guestCorpusAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'quran:17:80',
        },
        matchedFields: ['title'],
      },
    ])

    await expect(
      repository.search({ term: 'رب ادخلني مدخل صدق' }, guestCorpusAccess),
    ).resolves.toMatchObject([
      {
        item: {
          id: 'quran:17:80',
        },
        matchedFields: ['source_text'],
      },
    ])
  })

  it('returns Quran items with source and translation layers', async () => {
    const repository = createQuranCorpusRepository()
    const item = await repository.getItem('quran:17:80', guestCorpusAccess)

    expect(item).toMatchObject({
      id: 'quran:17:80',
      work: {
        id: 'quran:17',
        source: {
          sourceKind: 'quran',
          citationLabel: 'Quran Arabic text',
        },
      },
      passage: {
        id: 'quran:17:80',
        workId: 'quran:17',
        referenceLabel: '17:80',
        lines: [
          {
            id: 'quran:17:80:source:ar',
            role: 'source',
            language: 'ar',
            direction: 'rtl',
          },
        ],
      },
    })
    const qaraiTranslation = item?.passage.translations.find(
      (translation) => translation.id === 'quran:17:80:translation-layer:en-qarai',
    )

    expect(qaraiTranslation).toMatchObject({
      language: 'en',
      translator: "Ali Quli Qara'i",
      source: {
        citationLabel: "Ali Quli Qara'i English translation",
      },
      lines: [
        {
          id: 'quran:17:80:translation:en-qarai',
          role: 'translation',
          language: 'en',
        },
      ],
    })
    expect(item?.passage.translations.map((translation) => translation.id)).toEqual([
      'quran:17:80:translation-layer:en-qarai',
      'quran:17:80:translation-layer:en-sample',
    ])
  })

  it('returns Quran work and passage by stable ids', async () => {
    const repository = createQuranCorpusRepository()

    await expect(
      repository.getWork('quran:17', guestCorpusAccess),
    ).resolves.toMatchObject({
      id: 'quran:17',
      title: 'Al-Isra',
      subtitle: '(17) The Night Journey',
    })
    await expect(
      repository.getPassage('quran:17:80', guestCorpusAccess),
    ).resolves.toMatchObject({
      id: 'quran:17:80',
      sortKey: '017:080',
    })
    await expect(
      repository.getItem('quran:17:900', guestCorpusAccess),
    ).resolves.toBeNull()
  })

  it('keeps translation sources discoverable without hardcoding one translator', async () => {
    const repository = createQuranCorpusRepository()

    await expect(repository.listSources(guestCorpusAccess)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'quran:translation:en-qarai',
          translator: "Ali Quli Qara'i",
          language: 'en',
        }),
        expect.objectContaining({
          id: 'quran:translation:en-sample',
          translator: 'Sample Translator',
          language: 'en',
        }),
      ]),
    )
  })

  it('honors access context before returning Quran corpus content', async () => {
    const repository = createQuranCorpusRepository()
    const blockedAccess = {
      ...guestCorpusAccess,
      public: false,
    }

    await expect(repository.search({ term: '17:80' }, blockedAccess)).resolves.toEqual([])
    await expect(repository.getItem('quran:17:80', blockedAccess)).resolves.toBeNull()
    await expect(repository.getWork('quran:17', blockedAccess)).resolves.toBeNull()
    await expect(repository.listSources(blockedAccess)).resolves.toEqual([])
  })
})
