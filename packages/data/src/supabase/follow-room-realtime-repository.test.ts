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
  createSupabaseFollowRoomRealtimeRepository,
  followRoomPublishedSnapshotFromRealtimePayload,
  followRoomPublishedSnapshotToRealtimePayload,
  followRoomRealtimeChannelName,
} from './follow-room-realtime-repository'
import type {
  SupabaseFollowRoomRealtimeClient,
  SupabaseRealtimeChannel,
  SupabaseRealtimeMessage,
  SupabaseRealtimeStatus,
} from './follow-room-realtime-repository'

describe('Supabase follow room realtime repository', () => {
  it('publishes snapshots to a room-scoped broadcast channel', async () => {
    const client = createRealtimeClient()
    const repository = createSupabaseFollowRoomRealtimeRepository(client)
    const snapshot = createPublishedSnapshot()

    await expect(repository.publishSnapshot(snapshot)).resolves.toBeUndefined()

    expect(client.createdChannels).toEqual(['follow-room:room_1'])
    expect(client.channels[0]?.httpSentMessages).toEqual([
      {
        event: 'snapshot',
        payload: followRoomPublishedSnapshotToRealtimePayload(snapshot),
      },
    ])
    expect(client.removedChannelCount).toBe(1)
  })

  it('subscribes to room snapshots and ignores invalid or foreign messages', () => {
    const client = createRealtimeClient()
    const repository = createSupabaseFollowRoomRealtimeRepository(client)
    const received: unknown[] = []
    const subscription = repository.subscribeToRoomSnapshots('room_1', (snapshot) =>
      received.push(snapshot),
    )
    const channel = expectSingleChannel(client)

    channel.emitBroadcast({
      payload: { room: { id: 'room_1' } },
    })
    channel.emitBroadcast({
      payload: followRoomPublishedSnapshotToRealtimePayload(
        createPublishedSnapshot({ room: createRoom({ id: 'other_room' }) }),
      ),
    })
    channel.emitBroadcast({
      payload: followRoomPublishedSnapshotToRealtimePayload(createPublishedSnapshot()),
    })
    subscription.unsubscribe()

    expect(channel.subscribed).toBe(true)
    expect(channel.unsubscribeCount).toBe(1)
    expect(received).toEqual([createPublishedSnapshot()])
  })

  it('round-trips browse-allowed realtime payloads through domain constructors', () => {
    const payload = followRoomPublishedSnapshotToRealtimePayload(
      createPublishedSnapshot({
        snapshot: createSnapshot({
          stripItems: [
            createStripItem({
              contentId: 'quran:1:2',
              item: createSnapshotItem({
                contentId: 'quran:1:2',
                title: 'Al-Fatihah 1:2',
              }),
            }),
          ],
        }),
      }),
    )

    expect(followRoomPublishedSnapshotFromRealtimePayload(payload)).toEqual(
      createPublishedSnapshot({
        snapshot: createSnapshot({
          stripItems: [
            createStripItem({
              contentId: 'quran:1:2',
              item: createSnapshotItem({
                contentId: 'quran:1:2',
                title: 'Al-Fatihah 1:2',
              }),
            }),
          ],
        }),
      }),
    )
  })

  it('rejects malformed nested strip item payloads', () => {
    const payload = followRoomPublishedSnapshotToRealtimePayload(
      createPublishedSnapshot({
        snapshot: createSnapshot({
          stripItems: [
            createStripItem({
              contentId: 'quran:1:2',
              item: createSnapshotItem({
                contentId: 'quran:1:2',
                title: 'Al-Fatihah 1:2',
              }),
            }),
          ],
        }),
      }),
    )

    expect(
      followRoomPublishedSnapshotFromRealtimePayload({
        ...payload,
        snapshot: {
          ...payload.snapshot,
          stripItems: [
            {
              ...payload.snapshot.stripItems[0],
              item: { contentId: 'quran:1:2' },
            },
          ],
        },
      }),
    ).toBeNull()
  })

  it('rejects live-only payloads that try to expose strip items', () => {
    const payload = followRoomPublishedSnapshotToRealtimePayload(
      createPublishedSnapshot({
        room: createRoom({ audienceNavigationMode: 'live_only' }),
        snapshot: createSnapshot({
          audienceNavigationMode: 'live_only',
          stripItems: [],
        }),
      }),
    )

    expect(
      followRoomPublishedSnapshotFromRealtimePayload({
        ...payload,
        snapshot: {
          ...payload.snapshot,
          stripItems: [createStripItem({ contentId: 'quran:1:2' })],
        },
      }),
    ).toBeNull()
  })

  describe('blanked output', () => {
    const blankedItem = (): FollowRoomSnapshotItem => ({
      contentId: 'quran:1:1',
      kind: 'quran_verse',
      title: '',
      sourceLabel: '',
      segments: [],
      blanked: true,
    })
    const blankedRow = (overrides: Partial<FollowRoomSnapshotStripItem> = {}) =>
      createStripItem({
        title: '',
        sourceLabel: '',
        summary: '',
        blanked: true,
        ...overrides,
      })

    it('round-trips a blanked live_only snapshot instead of dropping it', () => {
      const published = createPublishedSnapshot({
        room: createRoom({ audienceNavigationMode: 'live_only' }),
        snapshot: createSnapshot({
          audienceNavigationMode: 'live_only',
          currentItem: blankedItem(),
          stripItems: [],
        }),
      })

      const parsed = followRoomPublishedSnapshotFromRealtimePayload(
        followRoomPublishedSnapshotToRealtimePayload(published),
      )

      expect(parsed?.snapshot.currentItem).toEqual(blankedItem())
    })

    it('round-trips a blanked browse_allowed snapshot with a text-free current row', () => {
      const published = createPublishedSnapshot({
        snapshot: createSnapshot({
          currentItem: blankedItem(),
          stripItems: [
            blankedRow({ current: true }),
            createStripItem({ contentId: 'quran:1:2', current: false }),
          ],
        }),
      })

      const parsed = followRoomPublishedSnapshotFromRealtimePayload(
        followRoomPublishedSnapshotToRealtimePayload(published),
      )

      expect(parsed?.snapshot.currentItem.blanked).toBe(true)
      expect(parsed?.snapshot.stripItems[0]).toEqual(blankedRow({ current: true }))
      expect(parsed?.snapshot.stripItems[1]?.summary).not.toBe('')
    })

    it('delivers a blank to a subscribed device, which never keeps the old slide', () => {
      const client = createRealtimeClient()
      const received: FollowRoomSnapshot[] = []
      createSupabaseFollowRoomRealtimeRepository(client).subscribeToRoomSnapshots(
        'room_1',
        (published) => received.push(published.snapshot),
      )

      expectSingleChannel(client).emitBroadcast({
        payload: followRoomPublishedSnapshotToRealtimePayload(
          createPublishedSnapshot({
            snapshot: createSnapshot({
              currentItem: blankedItem(),
              stripItems: [blankedRow({ current: true })],
            }),
          }),
        ),
      })

      expect(received).toHaveLength(1)
      expect(received[0]?.currentItem.blanked).toBe(true)
    })

    it('strips text from a blanked item and row a hostile payload still carried', () => {
      const payload = followRoomPublishedSnapshotToRealtimePayload(
        createPublishedSnapshot({
          snapshot: createSnapshot({
            currentItem: createSnapshotItem({ blanked: true }),
            stripItems: [createStripItem({ current: true, blanked: true })],
          }),
        }),
      )

      const parsed = followRoomPublishedSnapshotFromRealtimePayload(payload)

      expect(parsed?.snapshot.currentItem).toEqual(blankedItem())
      expect(parsed?.snapshot.stripItems[0]).toEqual(blankedRow({ current: true }))
    })

    it('still rejects a non-blank item or row with empty text', () => {
      const payload = followRoomPublishedSnapshotToRealtimePayload(
        createPublishedSnapshot(),
      )
      const withItem = (item: unknown) =>
        followRoomPublishedSnapshotFromRealtimePayload({
          ...payload,
          snapshot: { ...payload.snapshot, currentItem: item },
        })
      const withRow = (row: unknown) =>
        followRoomPublishedSnapshotFromRealtimePayload({
          ...payload,
          snapshot: { ...payload.snapshot, stripItems: [row] },
        })
      const item = payload.snapshot.currentItem
      const row = payload.snapshot.stripItems[0]

      expect(withItem({ ...item, title: '' })).toBeNull()
      expect(withItem({ ...item, sourceLabel: '' })).toBeNull()
      expect(withItem({ ...item, segments: undefined })).toBeNull()
      expect(withItem({ ...item, title: '', blanked: 'true' })).toBeNull()
      expect(withItem({ ...item, title: '', blanked: false })).toBeNull()
      expect(withRow({ ...row, summary: '' })).toBeNull()
      expect(withRow({ ...row, title: '' })).toBeNull()
      expect(withRow({ ...row, summary: '', blanked: 1 })).toBeNull()
      expect(withRow({ ...row, summary: '', blanked: false })).toBeNull()
    })
  })

  it('throws when Supabase rejects the broadcast publish', async () => {
    const client = createRealtimeClient({
      httpSendResult: {
        success: false,
        status: 408,
        error: 'Request timed out.',
      },
    })
    const repository = createSupabaseFollowRoomRealtimeRepository(client)

    await expect(repository.publishSnapshot(createPublishedSnapshot())).rejects.toThrow(
      'Follow room realtime publish failed with status 408: Request timed out.',
    )
  })
})

class FakeRealtimeChannel implements SupabaseRealtimeChannel {
  broadcastListener: ((message: SupabaseRealtimeMessage) => void) | undefined
  readonly httpSentMessages: Array<{
    event: string
    payload: unknown
  }> = []
  subscribed = false
  unsubscribeCount = 0

  constructor(
    private readonly httpSendResult:
      | { success: true }
      | { error: string; status: number; success: false } = { success: true },
  ) {}

  emitBroadcast(message: SupabaseRealtimeMessage): void {
    this.broadcastListener?.(message)
  }

  on(
    type: 'broadcast',
    filter: { event: 'snapshot' },
    listener: (message: SupabaseRealtimeMessage) => void,
  ): SupabaseRealtimeChannel {
    expect(type).toBe('broadcast')
    expect(filter).toEqual({ event: 'snapshot' })
    this.broadcastListener = listener

    return this
  }

  httpSend(
    event: string,
    payload: unknown,
  ): Promise<{ success: true } | { error: string; status: number; success: false }> {
    this.httpSentMessages.push({ event, payload })

    return Promise.resolve(this.httpSendResult)
  }

  send(): Promise<SupabaseRealtimeStatus> {
    throw new Error('Expected publish to use httpSend.')
  }

  subscribe(): SupabaseRealtimeChannel {
    this.subscribed = true

    return this
  }

  unsubscribe(): Promise<SupabaseRealtimeStatus> {
    this.unsubscribeCount += 1

    return Promise.resolve('ok')
  }
}

interface FakeRealtimeClient extends SupabaseFollowRoomRealtimeClient {
  channels: FakeRealtimeChannel[]
  createdChannels: string[]
  removedChannelCount: number
}

function createRealtimeClient(
  input: {
    httpSendResult?: { success: true } | { error: string; status: number; success: false }
  } = {},
): FakeRealtimeClient {
  const channels: FakeRealtimeChannel[] = []
  const createdChannels: string[] = []
  let removedChannelCount = 0

  return {
    channels,
    createdChannels,
    get removedChannelCount() {
      return removedChannelCount
    },
    channel(name) {
      createdChannels.push(name)
      const channel = new FakeRealtimeChannel(input.httpSendResult)
      channels.push(channel)

      return channel
    },
    removeChannel() {
      removedChannelCount += 1

      return Promise.resolve('ok')
    },
  }
}

function expectSingleChannel(client: FakeRealtimeClient): FakeRealtimeChannel {
  expect(client.createdChannels).toEqual([followRoomRealtimeChannelName('room_1')])
  expect(client.channels).toHaveLength(1)

  const channel = client.channels[0]

  if (!channel) {
    throw new Error('Expected fake realtime client to create a channel.')
  }

  return channel
}

function createPublishedSnapshot(
  overrides: Partial<{
    room: FollowRoom
    snapshot: FollowRoomSnapshot
    state: FollowRoomState
  }> = {},
) {
  return {
    room: createRoom(),
    snapshot: createSnapshot(),
    state: createState(),
    ...overrides,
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
    stripItems: [createStripItem()],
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
    current: contentId === 'quran:1:1',
    ...overrides,
  }
}
