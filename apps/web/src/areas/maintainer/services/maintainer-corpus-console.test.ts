import { describe, expect, it } from 'vitest'

import {
  createMaintainerCorpusOverview,
  filterMaintainerCorpusRows,
  maintainerCorpusRowToPreview,
} from './maintainer-corpus-console'
import type { MaintainerCorpusRow } from './maintainer-corpus-console'

describe('maintainer corpus console service', () => {
  it('counts corpus rows by moderation, source, and work kind', () => {
    const overview = createMaintainerCorpusOverview(
      [
        createRow({ id: 'quran:1', sourceKind: 'quran', workKind: 'quran' }),
        createRow({ id: 'quran:2', sourceKind: 'quran', workKind: 'quran' }),
        createRow({
          id: 'ziyarat:1',
          sourceKind: 'duas_org',
          workKind: 'ziyarat',
        }),
      ],
      new Date('2026-06-24T19:00:00.000Z'),
    )

    expect(overview).toEqual({
      totalRows: 3,
      generatedAtIso: '2026-06-24T19:00:00.000Z',
      moderationStateCounts: [{ id: 'approved_public', count: 3 }],
      sourceKindCounts: [
        { id: 'quran', count: 2 },
        { id: 'duas_org', count: 1 },
      ],
      workKindCounts: [
        { id: 'quran', count: 2 },
        { id: 'ziyarat', count: 1 },
      ],
    })
  })

  it('filters and previews corpus rows without mutating payloads', () => {
    const rows = [
      createRow({
        id: 'quran:1',
        searchText: 'Al-Fatihah opener',
        workKind: 'quran',
      }),
      createRow({
        id: 'ziyarat:1',
        searchText: 'Ziyarat Ashura prostrate yourself',
        workKind: 'ziyarat',
      }),
    ]

    expect(
      filterMaintainerCorpusRows(rows, {
        term: 'prostrate',
        workKind: 'ziyarat',
      }),
    ).toMatchObject([
      {
        id: 'ziyarat:1',
        textPreview: 'Ziyarat Ashura prostrate yourself',
      },
    ])
  })

  it('creates a bounded payload preview for inspection', () => {
    expect(
      maintainerCorpusRowToPreview(
        createRow({
          payload: {
            work: {
              title: 'Ziyarat Ashura',
            },
          },
        }),
      ).payloadPreview,
    ).toContain('Ziyarat Ashura')
  })
})

function createRow(overrides: Partial<MaintainerCorpusRow> = {}): MaintainerCorpusRow {
  return {
    id: 'corpus:item',
    sourceKind: 'duas_org',
    workKind: 'ziyarat',
    workTitle: 'Ziyarat Ashura',
    passageKind: 'ziyarat_line_group',
    referenceLabel: 'Line 1',
    sortKey: '001',
    language: 'ar',
    moderationState: 'approved_public',
    searchText: 'Ziyarat Ashura',
    ...overrides,
  }
}
