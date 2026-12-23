import { describe, expect, it } from 'vitest'

import { createManualCountdownTimerSpec } from '@wilayah/domain'
import type { ContentItem } from '@wilayah/domain'

import { getNoticeRowLabel, selectSavedNotices } from './library-notices'

function item(
  id: string,
  kind: ContentItem['kind'],
  updatedAt: string,
  extra: Partial<ContentItem> = {},
): ContentItem {
  return {
    id,
    kind,
    title: id,
    segments: [],
    source: { sourceKind: 'manual', label: 'Manual local entry' },
    tags: [],
    moderationState: 'private',
    createdAt: updatedAt,
    updatedAt,
    ...extra,
  }
}

describe('selectSavedNotices', () => {
  it('keeps notices only and lists the newest first', () => {
    const items = [
      item('announcement:old', 'announcement', '2026-12-01T10:00:00.000Z'),
      item('saved_deck:set', 'saved_deck', '2026-12-05T10:00:00.000Z'),
      item('custom_text:new', 'custom_text', '2026-12-03T10:00:00.000Z'),
      item('dua:kumayl:passage:001', 'dua', '2026-12-06T10:00:00.000Z'),
      item('lecture_note:mid', 'lecture_note', '2026-12-02T10:00:00.000Z'),
    ]

    expect(selectSavedNotices(items).map((notice) => notice.id)).toEqual([
      'custom_text:new',
      'lecture_note:mid',
      'announcement:old',
    ])
  })

  it('keeps the given order for notices saved at the same moment', () => {
    const items = [
      item('announcement:a', 'announcement', '2026-12-01T10:00:00.000Z'),
      item('announcement:b', 'announcement', '2026-12-01T10:00:00.000Z'),
    ]

    expect(selectSavedNotices(items).map((notice) => notice.id)).toEqual([
      'announcement:a',
      'announcement:b',
    ])
  })

  it('is empty when nothing is saved', () => {
    expect(selectSavedNotices([])).toEqual([])
  })
})

describe('getNoticeRowLabel', () => {
  it('names a notice by its kind and a countdown as a timer', () => {
    expect(getNoticeRowLabel(item('a', 'announcement', '2026-12-01T10:00:00.000Z'))).toBe(
      'Alert',
    )
    expect(getNoticeRowLabel(item('a', 'custom_text', '2026-12-01T10:00:00.000Z'))).toBe(
      'Text',
    )
    expect(getNoticeRowLabel(item('a', 'lecture_note', '2026-12-01T10:00:00.000Z'))).toBe(
      'Note',
    )
    expect(
      getNoticeRowLabel(
        item('a', 'announcement', '2026-12-01T10:00:00.000Z', {
          announcementTimer: createManualCountdownTimerSpec({
            durationSeconds: 300,
            label: 'Maghrib in:',
            language: 'en',
          }),
        }),
      ),
    ).toBe('Timer')
  })
})
