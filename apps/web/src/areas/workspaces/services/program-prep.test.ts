import { describe, expect, it } from 'vitest'

import {
  createNextProgramSortKey,
  createProgramEntryContentRef,
  getDefaultContentKindForEntrySource,
  getProgramEntryContentKindOptions,
} from './program-prep'

describe('program prep helpers', () => {
  it('builds content refs for existing corpus and saved content', () => {
    expect(
      createProgramEntryContentRef({
        sourceType: 'corpus_item',
        contentId: 'dua:kumayl',
        contentKind: 'dua',
      }),
    ).toEqual({
      type: 'corpus_item',
      corpusItemId: 'dua:kumayl',
      contentKind: 'dua',
    })
    expect(
      createProgramEntryContentRef({
        sourceType: 'saved_announcement',
        contentId: 'announcement_1',
        contentKind: 'announcement',
      }),
    ).toEqual({
      type: 'saved_announcement',
      savedAnnouncementId: 'announcement_1',
      contentKind: 'announcement',
    })
    expect(
      createProgramEntryContentRef({
        sourceType: 'saved_recitation_set',
        contentId: 'recitation_1',
        contentKind: 'noha',
      }),
    ).toEqual({
      type: 'saved_recitation_set',
      savedRecitationSetId: 'recitation_1',
      contentKind: 'noha',
    })
  })

  it('keeps source-specific content kind defaults', () => {
    expect(getDefaultContentKindForEntrySource('saved_announcement')).toBe('announcement')
    expect(getProgramEntryContentKindOptions('saved_recitation_set')).toEqual([
      'noha',
      'matam',
      'marshiya',
      'qasida',
    ])
    expect(createNextProgramSortKey(2)).toBe('030')
  })
})
