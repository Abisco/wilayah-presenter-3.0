import { describe, expect, it } from 'vitest'

import { createTextSegment } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import { getPreparedTextTarget } from './prepared-text-target'

const content: ContentItem = {
  id: 'announcement:parking',
  kind: 'announcement',
  title: 'Parking notice',
  segments: [
    createTextSegment({
      id: 'announcement:parking:primary',
      role: 'primary',
      text: 'Cars are being towed',
      language: 'en',
    }),
  ],
  source: { sourceKind: 'manual', label: 'Manual local entry' },
  tags: [],
  moderationState: 'private',
  createdAt: '2026-06-26T18:00:00.000Z',
  updatedAt: '2026-06-26T18:00:00.000Z',
}

describe('getPreparedTextTarget', () => {
  it('names the selected slide and says it is not on air when live is elsewhere', () => {
    const target = getPreparedTextTarget({
      selectedContent: content,
      live: { contentId: 'quran:1:1', mode: 'source-browse' },
    })

    expect(target?.label).toBe('Editing selected: Parking notice')
    expect(target?.note).toContain('Not on air')
  })

  it('warns that Quran and Hadith edits do not outlive the selection', () => {
    const verse = { ...content, id: 'quran:1:2', kind: 'quran_verse' } as ContentItem
    const target = getPreparedTextTarget({
      selectedContent: verse,
      live: { contentId: 'quran:1:1', mode: 'source-browse' },
    })

    expect(target?.note).toContain('dropped if you select another slide')
    expect(
      getPreparedTextTarget({
        selectedContent: content,
        live: { contentId: 'quran:1:1', mode: 'source-browse' },
      })?.note,
    ).not.toContain('dropped')
  })

  it('says the hall sees the edits when the selected slide is also on air', () => {
    const target = getPreparedTextTarget({
      selectedContent: content,
      live: { contentId: content.id, mode: 'source-browse' },
    })

    expect(target?.note).toContain('also on air')
  })

  it('has no target while the selection is still loading', () => {
    expect(getPreparedTextTarget({ selectedContent: null, live: null })).toBeNull()
  })
})
