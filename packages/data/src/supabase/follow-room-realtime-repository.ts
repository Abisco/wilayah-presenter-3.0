import {
  createFollowRoom,
  followRoomAudienceNavigationModes,
  followRoomPresenterModes,
  followRoomStatuses,
} from '@wilayah/domain'
import type {
  FollowRoom,
  FollowRoomAudienceNavigationMode,
  FollowRoomPresenterMode,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotStripItem,
  FollowRoomState,
  FollowRoomStatus,
} from '@wilayah/domain'

import type {
  CloudFollowRoomPublishedSnapshot,
  CloudFollowRoomRealtimeRepository,
  CloudFollowRoomRealtimeSubscription,
} from '../cloud/follow-room-repositories'
import {
  copySnapshotItem,
  copyStripItem,
  parseSnapshot,
  readLiteral,
  readNumber,
  readOptionalStringSpread,
  readRecord,
  readString,
} from './follow-room-snapshot-payload'

export const followRoomRealtimeSnapshotEvent = 'snapshot'

const followRoomRealtimeChannelPrefix = 'follow-room'

export type SupabaseRealtimeStatus = 'ok' | 'timed out' | 'error' | (string & {})

export interface SupabaseRealtimeMessage {
  event?: string
  payload?: unknown
  type?: string
}

export interface SupabaseRealtimeChannel {
  httpSend?(
    event: string,
    payload: unknown,
    options?: { timeout?: number },
  ): Promise<{ success: true } | { error: string; status: number; success: false }>
  on(
    type: 'broadcast',
    filter: { event: typeof followRoomRealtimeSnapshotEvent },
    listener: (message: SupabaseRealtimeMessage) => void,
  ): SupabaseRealtimeChannel
  send(message: {
    event: string
    payload: unknown
    type: 'broadcast'
  }): Promise<SupabaseRealtimeStatus>
  subscribe(
    listener?: (status: string, error?: Error) => void,
    timeout?: number,
  ): SupabaseRealtimeChannel
  unsubscribe(timeout?: number): Promise<SupabaseRealtimeStatus>
}

export interface SupabaseFollowRoomRealtimeClient {
  channel(name: string): SupabaseRealtimeChannel
  removeChannel?(channel: SupabaseRealtimeChannel): Promise<SupabaseRealtimeStatus>
}

export interface FollowRoomPublishedSnapshotRealtimePayload {
  room: FollowRoomRealtimeRoomPayload
  snapshot: FollowRoomRealtimeSnapshotPayload
  state: FollowRoomRealtimeStatePayload
}

interface FollowRoomRealtimeRoomPayload {
  id: string
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  createdAt: string
  createdByUserId: string
  expiresAt: string
  status: FollowRoomStatus
  updatedAt: string
  endedAt?: string
  programId?: string
  workspaceId?: string
}

interface FollowRoomRealtimeSnapshotPayload {
  roomId: string
  revision: number
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  currentItem: FollowRoomSnapshotItem
  generatedAt: string
  stripItems: readonly FollowRoomSnapshotStripItem[]
}

interface FollowRoomRealtimeStatePayload {
  roomId: string
  revision: number
  currentContentId: string
  presenterMode: FollowRoomPresenterMode
  updatedAt: string
  updatedByUserId: string
  currentPlaylistEntryId?: string
  currentProgramEntryId?: string
  currentProgramSectionId?: string
}

export function createSupabaseFollowRoomRealtimeRepository(
  client: SupabaseFollowRoomRealtimeClient,
): CloudFollowRoomRealtimeRepository {
  return {
    async publishSnapshot(input) {
      const channel = client.channel(followRoomRealtimeChannelName(input.room.id))
      const payload = followRoomPublishedSnapshotToRealtimePayload(input)

      try {
        if (channel.httpSend) {
          const result = await channel.httpSend(followRoomRealtimeSnapshotEvent, payload)

          if (!result.success) {
            throw new Error(
              `Follow room realtime publish failed with status ${result.status}: ${result.error}`,
            )
          }

          return
        }

        const status = await channel.send({
          event: followRoomRealtimeSnapshotEvent,
          payload,
          type: 'broadcast',
        })

        if (status !== 'ok') {
          throw new Error(`Follow room realtime publish failed with status ${status}.`)
        }
      } finally {
        void client.removeChannel?.(channel)
      }
    },

    subscribeToRoomSnapshots(roomId, listener) {
      const channel = client
        .channel(followRoomRealtimeChannelName(roomId))
        .on('broadcast', { event: followRoomRealtimeSnapshotEvent }, (message) => {
          const publishedSnapshot = followRoomPublishedSnapshotFromRealtimePayload(
            message.payload,
          )

          if (!publishedSnapshot || publishedSnapshot.room.id !== roomId) {
            return
          }

          listener(publishedSnapshot)
        })
        .subscribe()

      return createSubscription(channel)
    },
  }
}

export function followRoomRealtimeChannelName(roomId: string): string {
  return `${followRoomRealtimeChannelPrefix}:${roomId}`
}

export function followRoomPublishedSnapshotToRealtimePayload({
  room,
  snapshot,
  state,
}: CloudFollowRoomPublishedSnapshot): FollowRoomPublishedSnapshotRealtimePayload {
  return {
    room: {
      id: room.id,
      audienceNavigationMode: room.audienceNavigationMode,
      createdAt: room.createdAt,
      createdByUserId: room.createdByUserId,
      expiresAt: room.expiresAt,
      status: room.status,
      updatedAt: room.updatedAt,
      ...(room.endedAt ? { endedAt: room.endedAt } : {}),
      ...(room.programId ? { programId: room.programId } : {}),
      ...(room.workspaceId ? { workspaceId: room.workspaceId } : {}),
    },
    snapshot: {
      roomId: snapshot.roomId,
      revision: snapshot.revision,
      audienceNavigationMode: snapshot.audienceNavigationMode,
      currentItem: copySnapshotItem(snapshot.currentItem),
      generatedAt: snapshot.generatedAt,
      stripItems: snapshot.stripItems.map(copyStripItem),
    },
    state: {
      roomId: state.roomId,
      revision: state.revision,
      currentContentId: state.currentContentId,
      presenterMode: state.presenterMode,
      updatedAt: state.updatedAt,
      updatedByUserId: state.updatedByUserId,
      ...(state.currentPlaylistEntryId
        ? { currentPlaylistEntryId: state.currentPlaylistEntryId }
        : {}),
      ...(state.currentProgramEntryId
        ? { currentProgramEntryId: state.currentProgramEntryId }
        : {}),
      ...(state.currentProgramSectionId
        ? { currentProgramSectionId: state.currentProgramSectionId }
        : {}),
    },
  }
}

export function followRoomPublishedSnapshotFromRealtimePayload(
  payload: unknown,
): CloudFollowRoomPublishedSnapshot | null {
  const input = readRecord(payload)

  if (!input) {
    return null
  }

  const room = parseRoom(input.room)
  const state = parseState(input.state)
  const snapshot = parseSnapshot(input.snapshot)

  if (!room || !state || !snapshot) {
    return null
  }

  if (
    room.id !== state.roomId ||
    room.id !== snapshot.roomId ||
    state.revision !== snapshot.revision ||
    state.currentContentId !== snapshot.currentItem.contentId
  ) {
    return null
  }

  return {
    room,
    snapshot,
    state,
  }
}

function createSubscription(
  channel: SupabaseRealtimeChannel,
): CloudFollowRoomRealtimeSubscription {
  return {
    unsubscribe() {
      void channel.unsubscribe()
    },
  }
}

function parseRoom(payload: unknown): FollowRoom | null {
  const value = readRecord(payload)

  if (!value) {
    return null
  }

  const id = readString(value.id)
  const audienceNavigationMode = readLiteral(
    value.audienceNavigationMode,
    followRoomAudienceNavigationModes,
  )
  const createdAt = readString(value.createdAt)
  const createdByUserId = readString(value.createdByUserId)
  const expiresAt = readString(value.expiresAt)
  const status = readLiteral(value.status, followRoomStatuses)
  const updatedAt = readString(value.updatedAt)

  if (
    !id ||
    !audienceNavigationMode ||
    !createdAt ||
    !createdByUserId ||
    !expiresAt ||
    !status ||
    !updatedAt
  ) {
    return null
  }

  return createFollowRoom({
    id,
    audienceNavigationMode,
    createdAt,
    createdByUserId,
    expiresAt,
    status,
    updatedAt,
    ...readOptionalStringSpread('endedAt', value.endedAt),
    ...readOptionalStringSpread('programId', value.programId),
    ...readOptionalStringSpread('workspaceId', value.workspaceId),
  })
}

function parseState(payload: unknown): FollowRoomState | null {
  const value = readRecord(payload)

  if (!value) {
    return null
  }

  const roomId = readString(value.roomId)
  const revision = readNumber(value.revision)
  const currentContentId = readString(value.currentContentId)
  const presenterMode = readLiteral(value.presenterMode, followRoomPresenterModes)
  const updatedAt = readString(value.updatedAt)
  const updatedByUserId = readString(value.updatedByUserId)

  if (
    !roomId ||
    revision === null ||
    !currentContentId ||
    !presenterMode ||
    !updatedAt ||
    !updatedByUserId
  ) {
    return null
  }

  return {
    roomId,
    revision,
    currentContentId,
    presenterMode,
    updatedAt,
    updatedByUserId,
    ...readOptionalStringSpread('currentPlaylistEntryId', value.currentPlaylistEntryId),
    ...readOptionalStringSpread('currentProgramEntryId', value.currentProgramEntryId),
    ...readOptionalStringSpread('currentProgramSectionId', value.currentProgramSectionId),
  }
}
