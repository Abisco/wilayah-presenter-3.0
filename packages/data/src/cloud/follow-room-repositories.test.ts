import { describe, expect, it } from 'vitest'

import type {
  FollowRoom,
  FollowRoomSnapshot,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotStripItem,
  FollowRoomState,
} from '@wilayah/domain'
import { createFollowRoom, createFollowRoomSnapshot } from '@wilayah/domain'

import {
  CloudFollowRoomRepositoryError,
  createInMemoryFollowRoomRepository,
} from './follow-room-repositories'

describe('follow room cloud repository contracts', () => {
  it('starts active rooms with normalized human join codes', async () => {
    const repository = createInMemoryFollowRoomRepository()

    await expect(
      repository.startRoom({
        audienceNavigationMode: 'browse_allowed',
        createdAt: '2026-06-26T20:00:00.000Z',
        createdByUserId: 'user_1',
        expiresAt: '2026-06-26T23:00:00.000Z',
        joinCode: 'ab7-km9',
        workspaceId: 'workspace_1',
      }),
    ).resolves.toEqual({
      joinCode: 'AB7KM9',
      room: {
        id: 'follow_room_1',
        audienceNavigationMode: 'browse_allowed',
        createdAt: '2026-06-26T20:00:00.000Z',
        createdByUserId: 'user_1',
        expiresAt: '2026-06-26T23:00:00.000Z',
        status: 'active',
        updatedAt: '2026-06-26T20:00:00.000Z',
        workspaceId: 'workspace_1',
      },
    })
  })

  it('returns only sanitized active snapshots to room-code readers', async () => {
    const repository = createInMemoryFollowRoomRepository()
    const { room } = await repository.startRoom({
      audienceNavigationMode: 'live_only',
      createdAt: '2026-06-26T20:00:00.000Z',
      createdByUserId: 'user_1',
      expiresAt: '2026-06-26T23:00:00.000Z',
      joinCode: 'AB7KM9',
    })

    await repository.publishSnapshot({
      state: createState({ roomId: room.id, revision: 1 }),
      snapshot: createSnapshot({
        audienceNavigationMode: 'browse_allowed',
        roomId: room.id,
        revision: 1,
        stripItems: [
          createStripItem({ contentId: 'quran:1:1', current: true }),
          createStripItem({ contentId: 'quran:1:2', title: 'Al-Fatihah 1:2' }),
        ],
      }),
    })

    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'ab7-km9',
        nowIso: '2026-06-26T21:00:00.000Z',
      }),
    ).resolves.toEqual({
      status: 'found',
      roomId: room.id,
      snapshot: createSnapshot({
        audienceNavigationMode: 'live_only',
        roomId: room.id,
        revision: 1,
        stripItems: [],
      }),
    })
  })

  it('extends active room expiry when snapshots publish with a later timeout', async () => {
    const repository = createInMemoryFollowRoomRepository()
    const { room } = await repository.startRoom({
      audienceNavigationMode: 'browse_allowed',
      createdAt: '2026-06-26T20:00:00.000Z',
      createdByUserId: 'user_1',
      expiresAt: '2026-06-26T23:00:00.000Z',
      joinCode: 'AB7KM9',
    })

    await expect(
      repository.publishSnapshot({
        roomExpiresAt: '2026-06-27T00:05:00.000Z',
        state: createState({
          roomId: room.id,
          revision: 1,
          updatedAt: '2026-06-26T20:05:00.000Z',
        }),
        snapshot: createSnapshot({
          roomId: room.id,
          revision: 1,
          generatedAt: '2026-06-26T20:05:00.000Z',
        }),
      }),
    ).resolves.toMatchObject({
      room: {
        expiresAt: '2026-06-27T00:05:00.000Z',
        updatedAt: '2026-06-26T20:05:00.000Z',
      },
    })
  })

  it('distinguishes invalid, unknown, ended, expired, and unpublished rooms', async () => {
    const repository = createInMemoryFollowRoomRepository({
      rooms: [
        {
          joinCode: 'ACTVE7',
          room: createRoom({
            id: 'active_room',
            expiresAt: '2026-06-26T23:00:00.000Z',
          }),
        },
        {
          joinCode: 'ENDED7',
          room: createRoom({
            id: 'ended_room',
            endedAt: '2026-06-26T20:30:00.000Z',
            status: 'ended',
          }),
          snapshot: createSnapshot({ roomId: 'ended_room' }),
        },
        {
          joinCode: 'EXPR7A',
          room: createRoom({
            id: 'expired_room',
            expiresAt: '2026-06-26T20:30:00.000Z',
          }),
          snapshot: createSnapshot({ roomId: 'expired_room' }),
        },
      ],
    })

    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'AB10O',
        nowIso: '2026-06-26T21:00:00.000Z',
      }),
    ).resolves.toEqual({ status: 'invalid_code' })
    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'MSNGS7',
        nowIso: '2026-06-26T21:00:00.000Z',
      }),
    ).resolves.toEqual({ status: 'not_found' })
    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'ACTVE7',
        nowIso: '2026-06-26T21:00:00.000Z',
      }),
    ).resolves.toEqual({ status: 'no_snapshot' })
    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'ENDED7',
        nowIso: '2026-06-26T21:00:00.000Z',
      }),
    ).resolves.toEqual({ status: 'ended' })
    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'EXPR7A',
        nowIso: '2026-06-26T21:00:00.000Z',
      }),
    ).resolves.toEqual({ status: 'expired' })
  })

  it('rejects duplicate codes, inactive rooms, mismatched snapshots, and stale revisions', async () => {
    const repository = createInMemoryFollowRoomRepository()
    const { room } = await repository.startRoom({
      audienceNavigationMode: 'browse_allowed',
      createdAt: '2026-06-26T20:00:00.000Z',
      createdByUserId: 'user_1',
      expiresAt: '2026-06-26T23:00:00.000Z',
      joinCode: 'AB7KM9',
    })

    await expect(
      repository.startRoom({
        audienceNavigationMode: 'browse_allowed',
        createdAt: '2026-06-26T20:05:00.000Z',
        createdByUserId: 'user_2',
        expiresAt: '2026-06-26T23:00:00.000Z',
        joinCode: 'AB7-KM9',
      }),
    ).rejects.toMatchObject({
      code: 'duplicate_join_code',
    } satisfies Partial<CloudFollowRoomRepositoryError>)

    await expect(
      repository.publishSnapshot({
        state: createState({ roomId: room.id, revision: 1 }),
        snapshot: createSnapshot({
          currentItem: createSnapshotItem({ contentId: 'quran:1:2' }),
          roomId: room.id,
          revision: 1,
        }),
      }),
    ).rejects.toMatchObject({
      code: 'room_snapshot_mismatch',
    } satisfies Partial<CloudFollowRoomRepositoryError>)

    await repository.publishSnapshot({
      state: createState({ roomId: room.id, revision: 1 }),
      snapshot: createSnapshot({ roomId: room.id, revision: 1 }),
    })

    await expect(
      repository.publishSnapshot({
        state: createState({ roomId: room.id, revision: 1 }),
        snapshot: createSnapshot({ roomId: room.id, revision: 1 }),
      }),
    ).rejects.toMatchObject({
      code: 'stale_revision',
    } satisfies Partial<CloudFollowRoomRepositoryError>)

    await repository.endRoom({
      endedAt: '2026-06-26T21:00:00.000Z',
      roomId: room.id,
    })

    await expect(
      repository.publishSnapshot({
        state: createState({ roomId: room.id, revision: 2 }),
        snapshot: createSnapshot({ roomId: room.id, revision: 2 }),
      }),
    ).rejects.toMatchObject({
      code: 'room_not_active',
    } satisfies Partial<CloudFollowRoomRepositoryError>)
  })

  it('rejects seeded state that bypasses room snapshot invariants', () => {
    expectRepositoryError(() => {
      createInMemoryFollowRoomRepository({
        rooms: [
          {
            joinCode: 'AB7KM9',
            room: createRoom({ id: 'follow_room_1' }),
          },
          {
            joinCode: 'ab7-km9',
            room: createRoom({ id: 'follow_room_2' }),
          },
        ],
      })
    }, 'duplicate_join_code')

    expectRepositoryError(() => {
      createInMemoryFollowRoomRepository({
        rooms: [
          {
            joinCode: 'AB7KM9',
            room: createRoom({ id: 'follow_room_1' }),
            state: createState({ roomId: 'other_room' }),
          },
        ],
      })
    }, 'room_snapshot_mismatch')

    expectRepositoryError(() => {
      createInMemoryFollowRoomRepository({
        rooms: [
          {
            joinCode: 'CD7KM9',
            room: createRoom({ id: 'follow_room_1' }),
            snapshot: createSnapshot({
              roomId: 'follow_room_1',
              revision: 2,
            }),
            state: createState({
              roomId: 'follow_room_1',
              revision: 1,
            }),
          },
        ],
      })
    }, 'room_snapshot_mismatch')
  })
})

function expectRepositoryError(
  callback: () => void,
  code: CloudFollowRoomRepositoryError['code'],
): void {
  try {
    callback()
  } catch (error) {
    expect(error).toBeInstanceOf(CloudFollowRoomRepositoryError)
    expect(error).toMatchObject({ code })
    return
  }

  throw new Error(`Expected repository error ${code}.`)
}

function createRoom(overrides: Partial<FollowRoom> = {}): FollowRoom {
  return createFollowRoom({
    id: 'follow_room_1',
    audienceNavigationMode: 'browse_allowed',
    createdAt: '2026-06-26T20:00:00.000Z',
    createdByUserId: 'user_1',
    expiresAt: '2026-06-26T23:00:00.000Z',
    ...overrides,
  })
}

function createState(overrides: Partial<FollowRoomState> = {}): FollowRoomState {
  return {
    roomId: 'follow_room_1',
    revision: 1,
    currentContentId: 'quran:1:1',
    presenterMode: 'source_browse',
    updatedAt: '2026-06-26T20:05:00.000Z',
    updatedByUserId: 'user_1',
    ...overrides,
  }
}

function createSnapshot(overrides: Partial<FollowRoomSnapshot> = {}): FollowRoomSnapshot {
  return createFollowRoomSnapshot({
    roomId: 'follow_room_1',
    revision: 1,
    audienceNavigationMode: 'browse_allowed',
    currentItem: createSnapshotItem(),
    generatedAt: '2026-06-26T20:05:00.000Z',
    stripItems: [],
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
