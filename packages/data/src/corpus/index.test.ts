import { describe, expect, it } from 'vitest'

import { createCorpusId, guestCorpusAccess } from '@wilayah/domain'
import type { CorpusWork } from '@wilayah/domain'

import { filterVisibleCorpusWorks } from './index'

describe('corpus access filters', () => {
  it('filters works before repository search ranking or snippet creation', () => {
    const works = [
      createCorpusWork({ id: createCorpusId('quran', '1') }),
      createCorpusWork({
        id: createCorpusId('dua', 'kumayl'),
        kind: 'dua',
        moderationState: 'review_pending',
      }),
      createCorpusWork({
        id: createCorpusId('hadith', 'thaqalayn', 'al-kafi', '1'),
        kind: 'hadith',
        moderationState: 'private',
        owner: { type: 'workspace', workspaceId: 'mosque_1' },
      }),
    ]

    expect(
      filterVisibleCorpusWorks(works, guestCorpusAccess).map((work) => work.id),
    ).toEqual(['quran:1'])
    expect(
      filterVisibleCorpusWorks(works, {
        ...guestCorpusAccess,
        workspaceIds: ['mosque_1'],
      }).map((work) => work.id),
    ).toEqual(['quran:1', 'hadith:thaqalayn:al-kafi:1'])
  })
})

function createCorpusWork(input: Partial<CorpusWork> = {}): CorpusWork {
  const kind = input.kind ?? 'quran'

  return {
    id: createCorpusId(kind, 'sample'),
    kind,
    title: 'Sample work',
    source: {
      sourceKind: kind === 'hadith' ? 'thaqalayn' : 'quran',
      name: 'Sample source',
      citationLabel: 'Sample source',
      usage: 'approved_public',
    },
    tags: [],
    moderationState: 'approved_public',
    owner: { type: 'public' },
    ...input,
  }
}
