import {
  createFollowRoomSnapshot,
  type ContentKind,
  type FollowRoom,
  type FollowRoomAudienceNavigationMode,
  type FollowRoomPresenterMode,
  type FollowRoomSnapshotItem,
  type FollowRoomSnapshotStripItem,
} from '@wilayah/domain'

import {
  createInMemoryFollowRoomRepository,
  type CloudFollowRoomAudienceSnapshotReadResult,
  type CloudFollowRoomPublishedSnapshot,
  type CloudFollowRoomRealtimeRepository,
  type CloudFollowRoomRealtimeSubscription,
  type CloudFollowRoomRepository,
} from './follow-room-repositories'

export interface InMemoryFollowRoomRealtimeRepository extends CloudFollowRoomRealtimeRepository {
  readonly publishedSnapshots: readonly CloudFollowRoomPublishedSnapshot[]
  listenerCount(roomId: string): number
}

export interface CreateFollowRoomQaHarnessInput {
  readonly realtimeRepository?: InMemoryFollowRoomRealtimeRepository
  readonly repository?: CloudFollowRoomRepository
}

export interface FollowRoomQaHarness {
  readonly realtimeRepository: InMemoryFollowRoomRealtimeRepository
  readonly repository: CloudFollowRoomRepository
  createFollower(): FollowRoomQaFollowerClient
  createOperator(input?: CreateFollowRoomQaOperatorInput): FollowRoomQaOperatorClient
}

export interface CreateFollowRoomQaOperatorInput {
  readonly createdByUserId?: string
}

export interface FollowRoomQaOperatorClient {
  readonly activeRoom: FollowRoom | null
  endRoom(input?: FollowRoomQaEndInput): Promise<FollowRoom>
  publishSnapshot(
    input: FollowRoomQaPublishSnapshotInput,
  ): Promise<CloudFollowRoomPublishedSnapshot>
  startRoom(input: FollowRoomQaStartInput): Promise<FollowRoomQaStartedRoom>
}

export interface FollowRoomQaFollowerClient {
  readonly lastReadResult: CloudFollowRoomAudienceSnapshotReadResult | null
  readonly receivedSnapshots: readonly CloudFollowRoomPublishedSnapshot[]
  join(input: FollowRoomQaJoinInput): Promise<CloudFollowRoomAudienceSnapshotReadResult>
  unsubscribe(): void
}

export interface FollowRoomQaStartedRoom {
  joinCode: string
  publishedSnapshot: CloudFollowRoomPublishedSnapshot
  room: FollowRoom
}

export interface FollowRoomQaStartInput {
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  currentItem?: FollowRoomQaSnapshotItemInput
  createdAt?: string
  expiresAt?: string
  joinCode?: string
  roomExpiresAt?: string
  roomId?: string
  stripItems?: readonly FollowRoomQaSnapshotItemInput[]
  updatedAt?: string
}

export interface FollowRoomQaPublishSnapshotInput {
  currentItem: FollowRoomQaSnapshotItemInput
  presenterMode?: FollowRoomPresenterMode
  roomExpiresAt?: string
  stripItems?: readonly FollowRoomQaSnapshotItemInput[]
  updatedAt?: string
}

export interface FollowRoomQaEndInput {
  endedAt?: string
}

export interface FollowRoomQaJoinInput {
  joinCode: string
  nowIso?: string
}

export interface FollowRoomQaSnapshotItemInput {
  contentId: string
  kind?: ContentKind
  sourceLabel?: string
  summary?: string
  text?: string
  title?: string
}

const defaultCreatedAt = '2026-06-27T20:00:00.000Z'
const defaultExpiresAt = '2026-06-28T00:00:00.000Z'
const defaultJoinCode = 'AB7KM9'
const defaultNowIso = '2026-06-27T20:05:00.000Z'
const defaultUpdatedAt = '2026-06-27T20:05:00.000Z'
const defaultUserId = 'user_qa_operator'

export function createInMemoryFollowRoomRealtimeRepository(): InMemoryFollowRoomRealtimeRepository {
  const listenersByRoomId = new Map<
    string,
    Set<(snapshot: CloudFollowRoomPublishedSnapshot) => void>
  >()
  const publishedSnapshots: CloudFollowRoomPublishedSnapshot[] = []

  return {
    get publishedSnapshots() {
      return [...publishedSnapshots]
    },

    listenerCount(roomId) {
      return listenersByRoomId.get(roomId)?.size ?? 0
    },

    publishSnapshot(input) {
      publishedSnapshots.push(input)

      for (const listener of listenersByRoomId.get(input.room.id) ?? []) {
        listener(input)
      }

      return Promise.resolve()
    },

    subscribeToRoomSnapshots(roomId, listener) {
      const listeners = listenersByRoomId.get(roomId) ?? new Set()
      listeners.add(listener)
      listenersByRoomId.set(roomId, listeners)

      return {
        unsubscribe() {
          listeners.delete(listener)

          if (listeners.size === 0) {
            listenersByRoomId.delete(roomId)
          }
        },
      } satisfies CloudFollowRoomRealtimeSubscription
    },
  }
}

export function createFollowRoomQaHarness(
  input: CreateFollowRoomQaHarnessInput = {},
): FollowRoomQaHarness {
  const repository = input.repository ?? createInMemoryFollowRoomRepository()
  const realtimeRepository =
    input.realtimeRepository ?? createInMemoryFollowRoomRealtimeRepository()

  return {
    realtimeRepository,
    repository,

    createFollower() {
      return createFollowRoomQaFollowerClient({
        realtimeRepository,
        repository,
      })
    },

    createOperator(operatorInput = {}) {
      return createFollowRoomQaOperatorClient({
        createdByUserId: operatorInput.createdByUserId ?? defaultUserId,
        realtimeRepository,
        repository,
      })
    },
  }
}

function createFollowRoomQaOperatorClient({
  createdByUserId,
  realtimeRepository,
  repository,
}: {
  createdByUserId: string
  realtimeRepository: CloudFollowRoomRealtimeRepository
  repository: CloudFollowRoomRepository
}): FollowRoomQaOperatorClient {
  let activeRoom: FollowRoom | null = null
  let revision = 0

  const publishSnapshot = async (
    input: FollowRoomQaPublishSnapshotInput,
  ): Promise<CloudFollowRoomPublishedSnapshot> => {
    assertActiveRoom(activeRoom)

    const published = await repository.publishSnapshot({
      ...(input.roomExpiresAt ? { roomExpiresAt: input.roomExpiresAt } : {}),
      snapshot: createFollowRoomSnapshot({
        audienceNavigationMode: activeRoom.audienceNavigationMode,
        currentItem: qaItemToSnapshotItem(input.currentItem),
        generatedAt: input.updatedAt ?? defaultUpdatedAt,
        revision: revision + 1,
        roomId: activeRoom.id,
        stripItems: (input.stripItems ?? []).map(qaItemToStripItem),
      }),
      state: {
        roomId: activeRoom.id,
        revision: revision + 1,
        currentContentId: input.currentItem.contentId,
        presenterMode: input.presenterMode ?? 'source_browse',
        updatedAt: input.updatedAt ?? defaultUpdatedAt,
        updatedByUserId: createdByUserId,
      },
    })

    activeRoom = published.room
    revision = published.snapshot.revision
    await realtimeRepository.publishSnapshot(published)

    return published
  }

  return {
    get activeRoom() {
      return activeRoom
    },

    async endRoom(input = {}) {
      assertActiveRoom(activeRoom)

      const endedRoom = await repository.endRoom({
        endedAt: input.endedAt ?? '2026-06-27T21:00:00.000Z',
        roomId: activeRoom.id,
      })
      activeRoom = endedRoom

      return endedRoom
    },

    publishSnapshot,

    async startRoom(input) {
      const startResult = await repository.startRoom({
        audienceNavigationMode: input.audienceNavigationMode,
        createdAt: input.createdAt ?? defaultCreatedAt,
        createdByUserId,
        expiresAt: input.expiresAt ?? defaultExpiresAt,
        joinCode: input.joinCode ?? defaultJoinCode,
        ...(input.roomId ? { id: input.roomId } : {}),
      })

      activeRoom = startResult.room
      revision = 0

      const publishedSnapshot = await publishSnapshot({
        currentItem: input.currentItem ?? {
          contentId: 'quran:1:1',
          title: 'Al-Fatihah 1:1',
        },
        ...(input.roomExpiresAt ? { roomExpiresAt: input.roomExpiresAt } : {}),
        stripItems: input.stripItems ?? [],
        updatedAt: input.updatedAt ?? defaultUpdatedAt,
      })

      return {
        joinCode: startResult.joinCode,
        publishedSnapshot,
        room: publishedSnapshot.room,
      }
    },
  }
}

function createFollowRoomQaFollowerClient({
  realtimeRepository,
  repository,
}: {
  realtimeRepository: CloudFollowRoomRealtimeRepository
  repository: CloudFollowRoomRepository
}): FollowRoomQaFollowerClient {
  let lastReadResult: CloudFollowRoomAudienceSnapshotReadResult | null = null
  let subscription: CloudFollowRoomRealtimeSubscription | null = null
  const receivedSnapshots: CloudFollowRoomPublishedSnapshot[] = []

  return {
    get lastReadResult() {
      return lastReadResult
    },

    get receivedSnapshots() {
      return [...receivedSnapshots]
    },

    async join(input) {
      subscription?.unsubscribe()
      subscription = null
      receivedSnapshots.splice(0)

      const readResult = await repository.readAudienceSnapshot({
        joinCode: input.joinCode,
        nowIso: input.nowIso ?? defaultNowIso,
      })
      lastReadResult = readResult

      if (readResult.status === 'found') {
        subscription = realtimeRepository.subscribeToRoomSnapshots(
          readResult.roomId,
          (snapshot) => receivedSnapshots.push(snapshot),
        )
      }

      return readResult
    },

    unsubscribe() {
      subscription?.unsubscribe()
      subscription = null
    },
  }
}

function assertActiveRoom(room: FollowRoom | null): asserts room is FollowRoom {
  if (!room) {
    throw new Error('QA follow-room operator has not started a room.')
  }
}

function qaItemToSnapshotItem(
  input: FollowRoomQaSnapshotItemInput,
): FollowRoomSnapshotItem {
  return {
    contentId: input.contentId,
    kind: input.kind ?? 'quran_verse',
    sourceLabel: input.sourceLabel ?? input.title ?? input.contentId,
    title: input.title ?? input.contentId,
    segments: [
      {
        id: `${input.contentId}:primary`,
        role: 'primary',
        text: input.text ?? input.title ?? input.contentId,
        language: 'en',
        direction: 'ltr',
      },
    ],
  }
}

function qaItemToStripItem(
  input: FollowRoomQaSnapshotItemInput,
): FollowRoomSnapshotStripItem {
  return {
    id: `strip:${input.contentId}`,
    contentId: input.contentId,
    current: false,
    item: qaItemToSnapshotItem(input),
    sourceLabel: input.sourceLabel ?? input.title ?? input.contentId,
    summary: input.summary ?? input.text ?? input.title ?? input.contentId,
    title: input.title ?? input.contentId,
  }
}
