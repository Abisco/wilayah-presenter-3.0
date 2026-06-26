import { describe, expect, it } from 'vitest'

import { createCorpusId } from '@wilayah/domain'
import type { CorpusSource, CorpusTag } from '@wilayah/domain'

import { createDuasOrgV2CorpusItems, validateDuasOrgV2Data } from './duas-org-v2'
import type { DuasOrgV2Data } from './duas-org-v2'

describe('Duas.org v2 importer', () => {
  it('normalizes source JSON segments into ordered dua corpus passages', () => {
    const items = createDuasOrgV2CorpusItems({
      data: createDuaData(),
      workId: 'dua:sample',
      workKind: 'dua',
      source: duasOrgSource,
      tags: sampleTags,
    })

    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({
      id: 'dua:sample:passage:001',
      work: {
        id: 'dua:sample',
        kind: 'dua',
        title: 'Sample Dua',
        moderationState: 'review_pending',
        owner: { type: 'local' },
        source: {
          sourceKind: 'duas_org',
          license: 'No Copyright - Extend credit if using the content',
          provenanceNote: 'Imported from Duas.org v2 source JSON.',
        },
      },
      passage: {
        kind: 'dua_line_group',
        referenceLabel: 'Line 1',
        sortKey: '001',
      },
    })
    expect(items[0]?.passage.lines).toEqual([
      expect.objectContaining({
        id: 'dua:sample:passage:001:source:1',
        role: 'source',
        language: 'ar',
        direction: 'rtl',
        text: 'يَا الله',
      }),
    ])
    expect(items[0]?.passage.translations).toEqual([
      expect.objectContaining({
        id: 'dua:sample:passage:001:translation-layer:en-duas-org',
        translator: 'Duas.org unattributed English translation',
        lines: [expect.objectContaining({ role: 'translation', text: 'O Allah' })],
      }),
      expect.objectContaining({
        id: 'dua:sample:passage:001:transliteration-layer:duas-org',
        translator: 'Duas.org unattributed English translation',
        lines: [expect.objectContaining({ role: 'transliteration', text: 'ya allah' })],
      }),
    ])
  })

  it('keeps ordered instruction segments presentable instead of dropping them', () => {
    const items = createDuasOrgV2CorpusItems({
      data: {
        id: 'dua-with-instruction',
        title: 'Dua With Instruction',
        duas: [
          {
            type: 'dua',
            id: 'dua-1',
            title: 'Dua With Instruction',
            segments: [
              { type: 'instruction', text: 'Repeat the following phrase three times.' },
            ],
          },
        ],
      },
      workId: 'dua:with-instruction',
      workKind: 'dua',
      source: duasOrgSource,
      tags: [],
    })

    expect(items).toHaveLength(1)
    expect(items[0]?.passage).toMatchObject({
      referenceLabel: 'Instruction 1',
      lines: [
        {
          role: 'instruction',
          language: 'en',
          direction: 'ltr',
          text: 'Repeat the following phrase three times.',
        },
      ],
      translations: [],
      presentation: {
        groupLabel: 'Instruction',
      },
    })
  })

  it('reports missing Arabic, transliteration, and translation source fields', () => {
    const issues = validateDuasOrgV2Data({
      id: 'dua-bad',
      title: 'Bad Dua',
      duas: [
        {
          type: 'dua',
          id: 'dua-1',
          title: 'Bad Dua',
          segments: [
            {
              arabic: '',
              transliteration: '',
              translation: '',
            },
          ],
        },
      ],
    })

    expect(issues).toEqual([
      'dua-bad:dua-1:segment:1 Arabic text is required',
      'dua-bad:dua-1:segment:1 transliteration is required',
      'dua-bad:dua-1:segment:1 translation is required',
    ])
  })
})

function createDuaData(): DuasOrgV2Data {
  return {
    id: 'sample-dua',
    title: 'Sample Dua',
    duas: [
      {
        type: 'dua',
        id: 'dua-1',
        title: 'Sample Dua',
        segments: [
          {
            arabic: 'يَا الله',
            transliteration: 'ya allah',
            translation: 'O Allah',
          },
          {
            arabic: 'يَا رَحْمَٰنُ',
            transliteration: 'ya rahman',
            translation: 'O All-beneficent',
          },
        ],
      },
      {
        type: 'text',
        title: 'Background note',
      },
    ],
  }
}

const duasOrgSource: CorpusSource = {
  sourceKind: 'duas_org',
  name: 'Duas.org',
  citationLabel: 'Sample dua, Duas.org',
  url: 'https://www.duas.org/sample.html',
  importedAt: '2026-06-26T00:00:00.000Z',
  license: 'No Copyright - Extend credit if using the content',
  provenanceNote: 'Imported from Duas.org v2 source JSON.',
  translator: 'Duas.org unattributed English translation',
  usage: 'review_required',
}

const sampleTags: readonly CorpusTag[] = [
  {
    id: createCorpusId('dua', 'sample', 'tag', 'dua'),
    label: 'Dua',
    category: 'ritual',
  },
]
