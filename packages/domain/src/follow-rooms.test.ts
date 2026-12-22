import { describe, expect, it } from 'vitest'

import {
  createFollowRoom,
  createFollowRoomAudienceViewState,
  createFollowRoomSnapshot,
  endFollowRoom,
  expireFollowRoom,
  isFollowRoomReadable,
  normalizeFollowRoomJoinCode,
  validateFollowRoomJoinCode,
} from './index'
import type {
  FollowRoom,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotStripItem,
} from './index'

describe('follow room domain contracts', () => {
  it('tracks active, ended, and expired room lifecycle state', () => {
    const room = createRoom()

    expect(room.status).toBe('active')
    expect(isFollowRoomReadable(room, '2026-06-25T19:30:00.000Z')).toBe(true)
    expect(isFollowRoomReadable(room, '2026-06-25T22:00:01.000Z')).toBe(false)

    const endedRoom = endFollowRoom(room, '2026-06-25T20:00:00.000Z')
    expect(endedRoom).toMatchObject({
      status: 'ended',
      endedAt: '2026-06-25T20:00:00.000Z',
      updatedAt: '2026-06-25T20:00:00.000Z',
    })
    expect(isFollowRoomReadable(endedRoom, '2026-06-25T20:01:00.000Z')).toBe(false)

    const expiredRoom = expireFollowRoom(room, '2026-06-25T22:00:01.000Z')
    expect(expiredRoom.status).toBe('expired')
    expect(isFollowRoomReadable(expiredRoom, '2026-06-25T22:00:02.000Z')).toBe(false)
  })

  it('normalizes and validates room join codes for human entry', () => {
    expect(normalizeFollowRoomJoinCode('ab7-km9')).toBe('AB7KM9')
    expect(validateFollowRoomJoinCode('AB7-KM9')).toEqual([])
    expect(validateFollowRoomJoinCode('AB10O')).toEqual([
      'Follow room codes must be 6 to 10 characters.',
      'Follow room codes may use non-ambiguous uppercase letters and digits 2-9.',
    ])
  })

  it('sanitizes live-only snapshots by hiding strip and upcoming metadata', () => {
    const snapshot = createFollowRoomSnapshot({
      audienceNavigationMode: 'live_only',
      currentItem: createSnapshotItem({ contentId: 'quran:1:1' }),
      generatedAt: '2026-06-25T19:30:00.000Z',
      revision: 3,
      roomId: 'follow_room_1',
      stripItems: [
        createStripItem({ contentId: 'quran:1:1', current: true }),
        createStripItem({ contentId: 'quran:1:2', title: 'Al-Fatihah 1:2' }),
      ],
    })

    expect(snapshot.stripItems).toEqual([])
    expect(createFollowRoomAudienceViewState({ snapshot })).toEqual({
      state: 'live',
      canDetach: false,
      canGoLive: false,
      contentId: 'quran:1:1',
      item: createSnapshotItem({ contentId: 'quran:1:1' }),
      visibleStripItems: [],
    })
  })

  it('lets browse-allowed audience users detach only to visible snapshot items', () => {
    const snapshot = createFollowRoomSnapshot({
      audienceNavigationMode: 'browse_allowed',
      currentItem: createSnapshotItem({ contentId: 'quran:1:1' }),
      generatedAt: '2026-06-25T19:30:00.000Z',
      revision: 4,
      roomId: 'follow_room_1',
      stripItems: [
        createStripItem({
          contentId: 'quran:1:1',
          current: true,
          item: createSnapshotItem({ contentId: 'quran:1:1' }),
        }),
        createStripItem({
          contentId: 'quran:1:2',
          item: createSnapshotItem({
            contentId: 'quran:1:2',
            title: 'Al-Fatihah 1:2',
          }),
          title: 'Al-Fatihah 1:2',
        }),
      ],
    })

    expect(
      createFollowRoomAudienceViewState({
        detachedContentId: 'quran:1:2',
        snapshot,
      }),
    ).toMatchObject({
      state: 'detached',
      canDetach: true,
      canGoLive: true,
      contentId: 'quran:1:2',
      item: createSnapshotItem({
        contentId: 'quran:1:2',
        title: 'Al-Fatihah 1:2',
      }),
    })
    expect(
      createFollowRoomAudienceViewState({
        detachedContentId: 'private:workspace-note',
        snapshot,
      }),
    ).toMatchObject({
      state: 'live',
      canDetach: true,
      canGoLive: false,
      contentId: 'quran:1:1',
      item: createSnapshotItem({ contentId: 'quran:1:1' }),
    })
  })

  it('does not detach to strip items that only carry preview metadata', () => {
    const snapshot = createFollowRoomSnapshot({
      audienceNavigationMode: 'browse_allowed',
      currentItem: createSnapshotItem({ contentId: 'quran:1:1' }),
      generatedAt: '2026-06-25T19:30:00.000Z',
      revision: 5,
      roomId: 'follow_room_1',
      stripItems: [
        createStripItem({ contentId: 'quran:1:1', current: true }),
        createStripItem({ contentId: 'quran:1:2', title: 'Al-Fatihah 1:2' }),
      ],
    })

    expect(
      createFollowRoomAudienceViewState({
        detachedContentId: 'quran:1:2',
        snapshot,
      }),
    ).toMatchObject({
      state: 'live',
      canDetach: false,
      canGoLive: false,
      contentId: 'quran:1:1',
    })
  })

  it('shows a blanked current item, even to an audience detached to the same content', () => {
    const blankedItem = createSnapshotItem({
      contentId: 'quran:1:1',
      segments: [],
      title: '',
      sourceLabel: '',
      blanked: true,
    })
    const snapshot = createFollowRoomSnapshot({
      audienceNavigationMode: 'browse_allowed',
      currentItem: blankedItem,
      generatedAt: '2026-06-25T19:30:00.000Z',
      revision: 6,
      roomId: 'follow_room_1',
      stripItems: [
        createStripItem({
          contentId: 'quran:1:1',
          current: true,
          item: createSnapshotItem({ contentId: 'quran:1:1' }),
        }),
      ],
    })

    for (const detachedContentId of [undefined, 'quran:1:1']) {
      expect(
        createFollowRoomAudienceViewState({
          snapshot,
          ...(detachedContentId ? { detachedContentId } : {}),
        }),
      ).toMatchObject({ state: 'live', item: blankedItem })
    }
  })

  it('strips every word from a blanked item or row, however the payload got here', () => {
    const snapshot = createFollowRoomSnapshot({
      audienceNavigationMode: 'browse_allowed',
      currentItem: createSnapshotItem({ contentId: 'quran:1:1', blanked: true }),
      generatedAt: '2026-06-25T19:30:00.000Z',
      revision: 7,
      roomId: 'follow_room_1',
      stripItems: [
        createStripItem({
          contentId: 'quran:1:1',
          blanked: true,
          item: createSnapshotItem({ contentId: 'quran:1:1' }),
        }),
        createStripItem({
          contentId: 'quran:1:2',
          item: createSnapshotItem({ contentId: 'quran:1:2', blanked: true }),
        }),
      ],
    })

    expect(snapshot.currentItem).toEqual({
      contentId: 'quran:1:1',
      kind: 'quran_verse',
      title: '',
      sourceLabel: '',
      segments: [],
      blanked: true,
    })
    expect(snapshot.stripItems[0]).toEqual({
      id: 'strip:quran:1:1',
      contentId: 'quran:1:1',
      title: '',
      sourceLabel: '',
      summary: '',
      current: false,
      blanked: true,
    })
    expect(snapshot.stripItems[1]?.item).toMatchObject({
      title: '',
      sourceLabel: '',
      segments: [],
      blanked: true,
    })
    expect(JSON.stringify(snapshot.currentItem)).not.toContain('Al-Fatihah')
    expect(JSON.stringify(snapshot.stripItems[0])).not.toContain('Al-Fatihah')
  })
})

function createRoom(overrides: Partial<FollowRoom> = {}): FollowRoom {
  return createFollowRoom({
    id: 'follow_room_1',
    workspaceId: 'workspace_1',
    createdByUserId: 'user_1',
    audienceNavigationMode: 'browse_allowed',
    createdAt: '2026-06-25T19:00:00.000Z',
    expiresAt: '2026-06-25T22:00:00.000Z',
    ...overrides,
  })
}

function createSnapshotItem(
  overrides: Partial<FollowRoomSnapshotItem> = {},
): FollowRoomSnapshotItem {
  return {
    contentId: 'quran:1:1',
    kind: 'quran_verse',
    sourceLabel: 'Quran 1:1',
    title: 'Al-Fatihah 1:1',
    segments: [
      {
        id: 'segment_1',
        role: 'primary',
        text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
        language: 'ar',
        direction: 'rtl',
      },
      {
        id: 'segment_2',
        role: 'translation',
        text: 'In the Name of Allah, the All-beneficent, the All-merciful.',
        language: 'en',
        direction: 'ltr',
      },
    ],
    ...overrides,
  }
}

function createStripItem(
  overrides: Partial<FollowRoomSnapshotStripItem> = {},
): FollowRoomSnapshotStripItem {
  const contentId = overrides.contentId ?? 'quran:1:1'

  return {
    id: `strip:${contentId}`,
    contentId,
    title: 'Al-Fatihah 1:1',
    sourceLabel: 'Quran 1:1',
    summary: 'In the Name of Allah, the All-beneficent, the All-merciful.',
    current: false,
    ...overrides,
  }
}
