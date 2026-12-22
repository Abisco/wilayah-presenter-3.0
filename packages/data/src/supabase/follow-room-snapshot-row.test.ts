import { describe, expect, it } from 'vitest'

import { followRoomSnapshotRowToSnapshot } from './follow-room-repository'

describe('followRoomSnapshotRowToSnapshot', () => {
  it('strips text from a blanked item and row that an older payload still carried', () => {
    const hostileItem = {
      contentId: 'quran:1:3',
      kind: 'quran_verse',
      title: 'Al-Fatihah 1:3',
      sourceLabel: 'Quran 1:3',
      segments: [
        { id: 's1', role: 'primary', text: 'الرحمن', language: 'ar', direction: 'rtl' },
      ],
      blanked: true,
    }
    const hostileRow = {
      id: 'strip:quran:1:3',
      contentId: 'quran:1:3',
      title: 'Al-Fatihah 1:3',
      sourceLabel: 'Quran 1:3',
      summary: 'Al-Rahman',
      current: true,
      item: hostileItem,
      blanked: true,
    }

    const snapshot = followRoomSnapshotRowToSnapshot({
      room_id: 'room_1',
      revision: 3,
      audience_navigation_mode: 'browse_allowed',
      current_item_payload: hostileItem,
      strip_items_payload: [hostileRow],
      generated_at: '2026-06-26T20:15:00.000Z',
    })

    expect(snapshot.currentItem).toEqual({
      contentId: 'quran:1:3',
      kind: 'quran_verse',
      title: '',
      sourceLabel: '',
      segments: [],
      blanked: true,
    })
    expect(snapshot.stripItems).toEqual([
      {
        id: 'strip:quran:1:3',
        contentId: 'quran:1:3',
        title: '',
        sourceLabel: '',
        summary: '',
        current: true,
        blanked: true,
      },
    ])
  })

  it('leaves an unblanked item and row alone', () => {
    const item = {
      contentId: 'quran:1:1',
      kind: 'quran_verse',
      title: 'Al-Fatihah 1:1',
      sourceLabel: 'Quran 1:1',
      segments: [],
    }

    const snapshot = followRoomSnapshotRowToSnapshot({
      room_id: 'room_1',
      revision: 1,
      audience_navigation_mode: 'live_only',
      current_item_payload: item,
      strip_items_payload: [],
      generated_at: '2026-06-26T20:15:00.000Z',
    })

    expect(snapshot.currentItem).toEqual(item)
  })
})
