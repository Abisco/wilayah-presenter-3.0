import { describe, expect, it } from 'vitest'

import type {
  FollowRoom,
  FollowRoomSnapshot,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotStripItem,
  FollowRoomState,
} from '@wilayah/domain'
import { createFollowRoom, createFollowRoomSnapshot } from '@wilayah/domain'

import type { CloudFollowRoomRepositoryError } from '../cloud/follow-room-repositories'
import {
  createSupabaseFollowRoomRepository,
  hashFollowRoomJoinCode,
} from './follow-room-repository'
import type {
  FollowRoomRow,
  FollowRoomPublishedSnapshotRpcRow,
  SupabaseFollowRoomClient,
} from './follow-room-repository'

describe('Supabase follow room repository', () => {
  it('starts rooms with normalized join codes and lowercase hash storage', async () => {
    const client = createQueuedClient([
      {
        data: createRoomRow({
          id: 'room_1',
          room_code_hash: 'hash-ab7km9',
          workspace_id: 'workspace_1',
        }),
        error: null,
      },
    ])
    const repository = createSupabaseFollowRoomRepository(client, {
      hashJoinCode: (joinCode) => Promise.resolve(`hash-${joinCode.toLowerCase()}`),
    })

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
      room: createRoom({ id: 'room_1', workspaceId: 'workspace_1' }),
    })

    expect(client.operations).toEqual([
      {
        action: 'insert',
        filters: [],
        row: {
          audience_navigation_mode: 'browse_allowed',
          created_at: '2026-06-26T20:00:00.000Z',
          created_by_user_id: 'user_1',
          expires_at: '2026-06-26T23:00:00.000Z',
          room_code_hash: 'hash-ab7km9',
          workspace_id: 'workspace_1',
        },
        select:
          'id, workspace_id, program_id, created_by_user_id, status, audience_navigation_mode, expires_at, ended_at, created_at, updated_at',
        table: 'follow_rooms',
      },
    ])
  })

  it('maps room-code reads through the hash RPC without exposing tables', async () => {
    const client = createQueuedClient([
      {
        data: {
          status: 'found',
          room_id: 'room_1',
          revision: 3,
          audience_navigation_mode: 'browse_allowed',
          current_item_payload: createSnapshotItem({ contentId: 'quran:1:3' }),
          strip_items_payload: [
            createStripItem({ contentId: 'quran:1:2' }),
            createStripItem({ contentId: 'quran:1:3', current: true }),
          ],
          generated_at: '2026-06-26T20:15:00.000Z',
        },
        error: null,
      },
    ])
    const repository = createSupabaseFollowRoomRepository(client, {
      hashJoinCode: (joinCode) => Promise.resolve(`hash-${joinCode.toLowerCase()}`),
    })

    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'ab7-km9',
        nowIso: '2026-06-26T20:16:00.000Z',
      }),
    ).resolves.toEqual({
      roomId: 'room_1',
      snapshot: createSnapshot({
        audienceNavigationMode: 'browse_allowed',
        currentItem: createSnapshotItem({ contentId: 'quran:1:3' }),
        generatedAt: '2026-06-26T20:15:00.000Z',
        revision: 3,
        roomId: 'room_1',
        stripItems: [
          createStripItem({ contentId: 'quran:1:2' }),
          createStripItem({ contentId: 'quran:1:3', current: true }),
        ],
      }),
      status: 'found',
    })
    expect(client.operations).toEqual([
      {
        action: 'rpc',
        args: {
          p_now: '2026-06-26T20:16:00.000Z',
          p_room_code_hash: 'hash-ab7km9',
        },
        fn: 'read_follow_room_snapshot_by_code',
      },
    ])
  })

  it('keeps a blanked item and its text-free rows when an audience device reads', async () => {
    const blankedItem = {
      contentId: 'quran:1:3',
      kind: 'quran_verse',
      title: '',
      sourceLabel: '',
      segments: [],
      blanked: true,
    }
    const blankedRow = createStripItem({
      contentId: 'quran:1:3',
      current: true,
      title: '',
      sourceLabel: '',
      summary: '',
      blanked: true,
    })
    const client = createQueuedClient([
      {
        data: {
          status: 'found',
          room_id: 'room_1',
          revision: 3,
          audience_navigation_mode: 'browse_allowed',
          current_item_payload: blankedItem,
          strip_items_payload: [blankedRow],
          generated_at: '2026-06-26T20:15:00.000Z',
        },
        error: null,
      },
    ])
    const repository = createSupabaseFollowRoomRepository(client, {
      hashJoinCode: (joinCode) => Promise.resolve(`hash-${joinCode.toLowerCase()}`),
    })

    const result = await repository.readAudienceSnapshot({
      joinCode: 'ab7-km9',
      nowIso: '2026-06-26T20:16:00.000Z',
    })

    expect(result).toMatchObject({
      status: 'found',
      snapshot: { currentItem: blankedItem, stripItems: [blankedRow] },
    })
  })

  it('returns invalid_code before hashing malformed human room codes', async () => {
    const repository = createSupabaseFollowRoomRepository(createQueuedClient([]), {
      hashJoinCode: () => {
        throw new Error('hash should not run')
      },
    })

    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'AB10O',
        nowIso: '2026-06-26T20:16:00.000Z',
      }),
    ).resolves.toEqual({ status: 'invalid_code' })
  })

  it('maps non-found RPC statuses without requiring snapshot payloads', async () => {
    const client = createQueuedClient([
      {
        data: {
          status: 'not_found',
          room_id: null,
          revision: null,
          audience_navigation_mode: null,
          current_item_payload: null,
          strip_items_payload: null,
          generated_at: null,
        },
        error: null,
      },
    ])
    const repository = createSupabaseFollowRoomRepository(client, {
      hashJoinCode: (joinCode) => Promise.resolve(`hash-${joinCode.toLowerCase()}`),
    })

    await expect(
      repository.readAudienceSnapshot({
        joinCode: 'AB7KM9',
        nowIso: '2026-06-26T20:16:00.000Z',
      }),
    ).resolves.toEqual({ status: 'not_found' })
  })

  it('maps stale publish RPC failures to repository errors', async () => {
    const client = createQueuedClient([
      {
        data: null,
        error: createSupabaseError('23514', 'Follow room snapshot revision is stale.'),
      },
    ])
    const repository = createSupabaseFollowRoomRepository(client)

    await expect(
      repository.publishSnapshot({
        state: createState({ revision: 3, roomId: 'room_1' }),
        snapshot: createSnapshot({ revision: 3, roomId: 'room_1' }),
      }),
    ).rejects.toMatchObject({
      code: 'stale_revision',
    } satisfies Partial<CloudFollowRoomRepositoryError>)
    expect(client.operations).toHaveLength(1)
    expect(client.operations[0]?.action).toBe('rpc')
    expect(client.operations[0]?.fn).toBe('publish_follow_room_snapshot')
    expect(client.operations[0]?.args).toMatchObject({
      p_current_content_id: 'quran:1:1',
      p_revision: 3,
      p_room_id: 'room_1',
    })
  })

  it('publishes snapshots through the transactional RPC', async () => {
    const client = createQueuedClient([
      {
        data: createPublishedSnapshotRpcRow({
          expires_at: '2026-06-27T00:05:00.000Z',
          revision: 1,
          room_audience_navigation_mode: 'live_only',
          room_id: 'room_1',
          snapshot_audience_navigation_mode: 'live_only',
          strip_items_payload: [],
        }),
        error: null,
      },
    ])
    const repository = createSupabaseFollowRoomRepository(client)

    await expect(
      repository.publishSnapshot({
        roomExpiresAt: '2026-06-27T00:05:00.000Z',
        state: createState({ revision: 1, roomId: 'room_1' }),
        snapshot: createSnapshot({
          revision: 1,
          roomId: 'room_1',
          stripItems: [createStripItem({ contentId: 'quran:1:2' })],
        }),
      }),
    ).resolves.toEqual({
      room: createRoom({
        audienceNavigationMode: 'live_only',
        expiresAt: '2026-06-27T00:05:00.000Z',
        id: 'room_1',
      }),
      snapshot: createSnapshot({
        audienceNavigationMode: 'live_only',
        revision: 1,
        roomId: 'room_1',
        stripItems: [],
      }),
      state: createState({ revision: 1, roomId: 'room_1' }),
    })

    expect(client.operations).toHaveLength(1)
    expect(client.operations[0]).toMatchObject({
      action: 'rpc',
      args: {
        p_current_content_id: 'quran:1:1',
        p_current_item_payload: createSnapshotItem(),
        p_expires_at: '2026-06-27T00:05:00.000Z',
        p_generated_at: '2026-06-26T20:05:00.000Z',
        p_presenter_mode: 'source_browse',
        p_revision: 1,
        p_room_id: 'room_1',
        p_strip_items_payload: [createStripItem({ contentId: 'quran:1:2' })],
        p_updated_at: '2026-06-26T20:05:00.000Z',
      },
      fn: 'publish_follow_room_snapshot',
    })
  })

  it('hashes normalized join codes with SHA-256 hex by default', async () => {
    await expect(hashFollowRoomJoinCode('ab7-km9')).resolves.toMatch(/^[a-f0-9]{64}$/)
    await expect(hashFollowRoomJoinCode('ab7-km9')).resolves.toBe(
      await hashFollowRoomJoinCode('AB7KM9'),
    )
  })
})

interface QueuedResponse {
  data: unknown
  error: Error | null
}

interface QueuedOperation {
  action: string
  args?: Record<string, unknown>
  filters?: Array<{ column: string; value: string }>
  fn?: string
  limit?: number
  options?: Record<string, unknown>
  row?: Record<string, unknown>
  select?: string
  table?: string
}

interface QueuedClient extends SupabaseFollowRoomClient {
  operations: QueuedOperation[]
}

function createQueuedClient(responses: QueuedResponse[]): QueuedClient {
  const operations: QueuedOperation[] = []
  const nextResponse = (): QueuedResponse => {
    const response = responses.shift()

    if (!response) {
      throw new Error('Queued Supabase client response was not configured.')
    }

    return response
  }

  return {
    operations,
    from(table) {
      return {
        insert(row) {
          const operation = { action: 'insert', filters: [], row, table }
          operations.push(operation)
          return createMutation(operation, nextResponse)
        },
        update(row) {
          const operation = { action: 'update', filters: [], row, table }
          operations.push(operation)
          return createUpdateMutation(operation, nextResponse)
        },
        upsert(row, options) {
          const operation = {
            action: 'upsert',
            filters: [],
            options,
            row,
            table,
          }
          operations.push(operation)
          return createMutation(operation, nextResponse)
        },
      }
    },
    rpc(fn, args) {
      const operation = { action: 'rpc', args, fn }
      operations.push(operation)
      return {
        single: () => Promise.resolve(nextResponse()),
      }
    },
  }
}

function createMutation(operation: QueuedOperation, nextResponse: () => QueuedResponse) {
  return {
    select(columns: string) {
      operation.select = columns
      return {
        single: () => Promise.resolve(nextResponse()),
      }
    },
  }
}

function createUpdateMutation(
  operation: QueuedOperation,
  nextResponse: () => QueuedResponse,
) {
  return {
    eq(column: string, value: string) {
      operation.filters?.push({ column, value })
      return this
    },
    select(columns: string) {
      operation.select = columns
      return {
        single: () => Promise.resolve(nextResponse()),
      }
    },
  }
}

function createRoom(overrides: Partial<FollowRoom> = {}): FollowRoom {
  return createFollowRoom({
    id: 'room_1',
    audienceNavigationMode: 'browse_allowed',
    createdAt: '2026-06-26T20:00:00.000Z',
    createdByUserId: 'user_1',
    expiresAt: '2026-06-26T23:00:00.000Z',
    ...overrides,
  })
}

function createRoomRow(
  overrides: Partial<FollowRoomRow> & { room_code_hash?: string } = {},
): FollowRoomRow & { room_code_hash?: string } {
  return {
    id: 'room_1',
    workspace_id: null,
    program_id: null,
    created_by_user_id: 'user_1',
    status: 'active',
    audience_navigation_mode: 'browse_allowed',
    expires_at: '2026-06-26T23:00:00.000Z',
    ended_at: null,
    created_at: '2026-06-26T20:00:00.000Z',
    updated_at: '2026-06-26T20:00:00.000Z',
    ...overrides,
  }
}

function createPublishedSnapshotRpcRow(
  overrides: Partial<FollowRoomPublishedSnapshotRpcRow> = {},
): FollowRoomPublishedSnapshotRpcRow {
  return {
    room_id: 'room_1',
    workspace_id: null,
    program_id: null,
    created_by_user_id: 'user_1',
    status: 'active',
    room_audience_navigation_mode: 'browse_allowed',
    expires_at: '2026-06-26T23:00:00.000Z',
    ended_at: null,
    created_at: '2026-06-26T20:00:00.000Z',
    updated_at: '2026-06-26T20:00:00.000Z',
    revision: 1,
    current_content_id: 'quran:1:1',
    presenter_mode: 'source_browse',
    current_playlist_entry_id: null,
    current_program_section_id: null,
    current_program_entry_id: null,
    updated_by_user_id: 'user_1',
    state_updated_at: '2026-06-26T20:05:00.000Z',
    snapshot_audience_navigation_mode: 'browse_allowed',
    current_item_payload: createSnapshotItem(),
    strip_items_payload: [],
    generated_at: '2026-06-26T20:05:00.000Z',
    ...overrides,
  }
}

function createState(overrides: Partial<FollowRoomState> = {}): FollowRoomState {
  return {
    roomId: 'room_1',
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
    roomId: 'room_1',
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
    ],
    ...overrides,
  }
}

function createSupabaseError(code: string, message: string): Error & { code: string } {
  return Object.assign(new Error(message), { code })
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
