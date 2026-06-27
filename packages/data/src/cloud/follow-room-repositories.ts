import {
  createFollowRoom,
  createFollowRoomSnapshot,
  endFollowRoom,
  followRoomAudienceNavigationModes,
  isFollowRoomReadable,
  normalizeFollowRoomJoinCode,
  validateFollowRoomJoinCode,
} from '@wilayah/domain'
import type {
  FollowRoom,
  FollowRoomAudienceNavigationMode,
  FollowRoomSnapshot,
  FollowRoomState,
} from '@wilayah/domain'

export interface CloudFollowRoomStartInput {
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  createdAt: string
  createdByUserId: string
  expiresAt: string
  joinCode: string
  id?: string
  programId?: string
  workspaceId?: string
}

export interface CloudFollowRoomStartResult {
  joinCode: string
  room: FollowRoom
}

export interface CloudFollowRoomEndInput {
  endedAt: string
  roomId: string
}

export interface CloudFollowRoomSnapshotPublishInput {
  roomExpiresAt?: string
  snapshot: FollowRoomSnapshot
  state: FollowRoomState
}

export interface CloudFollowRoomPublishedSnapshot {
  room: FollowRoom
  snapshot: FollowRoomSnapshot
  state: FollowRoomState
}

export interface CloudFollowRoomAudienceSnapshotReadInput {
  joinCode: string
  nowIso: string
}

export type CloudFollowRoomAudienceSnapshotReadResult =
  | {
      status: 'found'
      roomId: string
      snapshot: FollowRoomSnapshot
    }
  | {
      status: 'ended' | 'expired' | 'invalid_code' | 'no_snapshot' | 'not_found'
    }

export interface CloudFollowRoomRepository {
  endRoom(input: CloudFollowRoomEndInput): Promise<FollowRoom>
  publishSnapshot(
    input: CloudFollowRoomSnapshotPublishInput,
  ): Promise<CloudFollowRoomPublishedSnapshot>
  readAudienceSnapshot(
    input: CloudFollowRoomAudienceSnapshotReadInput,
  ): Promise<CloudFollowRoomAudienceSnapshotReadResult>
  startRoom(input: CloudFollowRoomStartInput): Promise<CloudFollowRoomStartResult>
}

export interface CloudFollowRoomRealtimeSubscription {
  unsubscribe(): void
}

export interface CloudFollowRoomRealtimeRepository {
  publishSnapshot(input: CloudFollowRoomPublishedSnapshot): Promise<void>
  subscribeToRoomSnapshots(
    roomId: string,
    listener: (snapshot: CloudFollowRoomPublishedSnapshot) => void,
  ): CloudFollowRoomRealtimeSubscription
}

export type CloudFollowRoomRepositoryErrorCode =
  | 'duplicate_join_code'
  | 'invalid_audience_navigation_mode'
  | 'invalid_join_code'
  | 'room_not_active'
  | 'room_not_found'
  | 'room_snapshot_mismatch'
  | 'stale_revision'

export class CloudFollowRoomRepositoryError extends Error {
  readonly code: CloudFollowRoomRepositoryErrorCode

  constructor(code: CloudFollowRoomRepositoryErrorCode, message: string) {
    super(message)
    this.name = 'CloudFollowRoomRepositoryError'
    this.code = code
  }
}

export interface CreateInMemoryFollowRoomRepositorySeed {
  joinCode: string
  room: FollowRoom
  snapshot?: FollowRoomSnapshot
  state?: FollowRoomState
}

export interface CreateInMemoryFollowRoomRepositoryInput {
  readonly rooms?: readonly CreateInMemoryFollowRoomRepositorySeed[]
}

export function createInMemoryFollowRoomRepository(
  input: CreateInMemoryFollowRoomRepositoryInput = {},
): CloudFollowRoomRepository {
  const roomsById = new Map<string, FollowRoom>()
  const roomIdsByJoinCode = new Map<string, string>()
  const snapshotsByRoomId = new Map<string, FollowRoomSnapshot>()
  const statesByRoomId = new Map<string, FollowRoomState>()

  for (const seed of input.rooms ?? []) {
    const joinCode = normalizeAndAssertJoinCode(seed.joinCode)
    assertSeedMatchesContract(seed)

    if (roomIdsByJoinCode.has(joinCode)) {
      throw new CloudFollowRoomRepositoryError(
        'duplicate_join_code',
        'Follow room join code is already in use.',
      )
    }

    roomsById.set(seed.room.id, seed.room)
    roomIdsByJoinCode.set(joinCode, seed.room.id)

    if (seed.snapshot) {
      snapshotsByRoomId.set(
        seed.room.id,
        sanitizeSnapshotForRoom(seed.room, seed.snapshot),
      )
    }

    if (seed.state) {
      statesByRoomId.set(seed.room.id, seed.state)
    }
  }

  return {
    endRoom({ endedAt, roomId }) {
      const room = roomsById.get(roomId)

      if (!room) {
        return Promise.reject(
          new CloudFollowRoomRepositoryError(
            'room_not_found',
            `Follow room ${roomId} was not found.`,
          ),
        )
      }

      const endedRoom = endFollowRoom(room, endedAt)
      roomsById.set(roomId, endedRoom)

      return Promise.resolve(endedRoom)
    },

    publishSnapshot(input) {
      const { snapshot, state } = input
      const room = roomsById.get(state.roomId)

      if (!room) {
        return Promise.reject(
          new CloudFollowRoomRepositoryError(
            'room_not_found',
            `Follow room ${state.roomId} was not found.`,
          ),
        )
      }

      if (room.status !== 'active') {
        return Promise.reject(
          new CloudFollowRoomRepositoryError(
            'room_not_active',
            `Follow room ${state.roomId} is not active.`,
          ),
        )
      }

      const snapshotMismatchError = getSnapshotStateMismatchError(snapshot, state)

      if (snapshotMismatchError) {
        return Promise.reject(snapshotMismatchError)
      }

      const revisionError = getStaleRevisionError(
        snapshotsByRoomId.get(state.roomId),
        snapshot.revision,
      )

      if (revisionError) {
        return Promise.reject(revisionError)
      }

      const nextRoom = extendRoomExpiry(room, state.updatedAt, input.roomExpiresAt)
      const sanitizedSnapshot = sanitizeSnapshotForRoom(nextRoom, snapshot)
      roomsById.set(state.roomId, nextRoom)
      statesByRoomId.set(state.roomId, state)
      snapshotsByRoomId.set(state.roomId, sanitizedSnapshot)

      return Promise.resolve({
        room: nextRoom,
        snapshot: sanitizedSnapshot,
        state,
      })
    },

    readAudienceSnapshot({ joinCode, nowIso }) {
      const normalizedJoinCode = normalizeFollowRoomJoinCode(joinCode)
      const codeErrors = validateFollowRoomJoinCode(normalizedJoinCode)

      if (codeErrors.length > 0) {
        return Promise.resolve({ status: 'invalid_code' as const })
      }

      const roomId = roomIdsByJoinCode.get(normalizedJoinCode)

      if (!roomId) {
        return Promise.resolve({ status: 'not_found' as const })
      }

      const room = roomsById.get(roomId)

      if (!room) {
        return Promise.resolve({ status: 'not_found' as const })
      }

      if (room.status === 'ended') {
        return Promise.resolve({ status: 'ended' as const })
      }

      if (room.status === 'expired' || !isFollowRoomReadable(room, nowIso)) {
        return Promise.resolve({ status: 'expired' as const })
      }

      const snapshot = snapshotsByRoomId.get(room.id)

      if (!snapshot) {
        return Promise.resolve({ status: 'no_snapshot' as const })
      }

      return Promise.resolve({
        status: 'found',
        roomId: room.id,
        snapshot,
      } as const)
    },

    startRoom(input) {
      const audienceNavigationModeError = getAudienceNavigationModeError(
        input.audienceNavigationMode,
      )

      if (audienceNavigationModeError) {
        return Promise.reject(audienceNavigationModeError)
      }

      const joinCodeResult = normalizeJoinCode(input.joinCode)

      if (!joinCodeResult.ok) {
        return Promise.reject(joinCodeResult.error)
      }

      const joinCode = joinCodeResult.joinCode

      if (roomIdsByJoinCode.has(joinCode)) {
        return Promise.reject(
          new CloudFollowRoomRepositoryError(
            'duplicate_join_code',
            'Follow room join code is already in use.',
          ),
        )
      }

      const room = createFollowRoom({
        id: input.id ?? `follow_room_${roomsById.size + 1}`,
        audienceNavigationMode: input.audienceNavigationMode,
        createdAt: input.createdAt,
        createdByUserId: input.createdByUserId,
        expiresAt: input.expiresAt,
        ...(input.programId ? { programId: input.programId } : {}),
        ...(input.workspaceId ? { workspaceId: input.workspaceId } : {}),
      })

      roomsById.set(room.id, room)
      roomIdsByJoinCode.set(joinCode, room.id)

      return Promise.resolve({ joinCode, room })
    },
  }
}

function getAudienceNavigationModeError(
  value: FollowRoomAudienceNavigationMode,
): CloudFollowRoomRepositoryError | null {
  if (!followRoomAudienceNavigationModes.includes(value)) {
    return new CloudFollowRoomRepositoryError(
      'invalid_audience_navigation_mode',
      `Follow room audience navigation mode ${value} is not allowed.`,
    )
  }

  return null
}

function assertSeedMatchesContract(seed: CreateInMemoryFollowRoomRepositorySeed): void {
  const snapshot = seed.snapshot
  const state = seed.state

  if (state && state.roomId !== seed.room.id) {
    throw new CloudFollowRoomRepositoryError(
      'room_snapshot_mismatch',
      'Seed follow-room state roomId must match the seeded room id.',
    )
  }

  if (snapshot && snapshot.roomId !== seed.room.id) {
    throw new CloudFollowRoomRepositoryError(
      'room_snapshot_mismatch',
      'Seed follow-room snapshot roomId must match the seeded room id.',
    )
  }

  if (snapshot && state) {
    const snapshotMismatchError = getSnapshotStateMismatchError(snapshot, state)

    if (snapshotMismatchError) {
      throw snapshotMismatchError
    }
  }

  // NOTE: Inactive rooms may retain their last snapshot. Audience reads check
  // room status before returning snapshots, so this can represent a room that
  // published while active and was ended or expired later.
}

function getStaleRevisionError(
  existingSnapshot: FollowRoomSnapshot | undefined,
  nextRevision: number,
): CloudFollowRoomRepositoryError | null {
  if (existingSnapshot && existingSnapshot.revision >= nextRevision) {
    return new CloudFollowRoomRepositoryError(
      'stale_revision',
      `Follow room snapshot revision ${nextRevision} is not newer than ${existingSnapshot.revision}.`,
    )
  }

  return null
}

function getSnapshotStateMismatchError(
  snapshot: FollowRoomSnapshot,
  state: FollowRoomState,
): CloudFollowRoomRepositoryError | null {
  if (
    snapshot.roomId !== state.roomId ||
    snapshot.revision !== state.revision ||
    snapshot.currentItem.contentId !== state.currentContentId
  ) {
    return new CloudFollowRoomRepositoryError(
      'room_snapshot_mismatch',
      'Follow room snapshot must match the room state revision and current item.',
    )
  }

  return null
}

function normalizeAndAssertJoinCode(joinCode: string): string {
  const result = normalizeJoinCode(joinCode)

  if (!result.ok) {
    throw result.error
  }

  return result.joinCode
}

function normalizeJoinCode(
  joinCode: string,
): { ok: true; joinCode: string } | { ok: false; error: CloudFollowRoomRepositoryError } {
  const normalizedJoinCode = normalizeFollowRoomJoinCode(joinCode)
  const errors = validateFollowRoomJoinCode(normalizedJoinCode)

  if (errors.length > 0) {
    return {
      ok: false,
      error: new CloudFollowRoomRepositoryError('invalid_join_code', errors.join(' ')),
    }
  }

  return {
    ok: true,
    joinCode: normalizedJoinCode,
  }
}

function sanitizeSnapshotForRoom(
  room: FollowRoom,
  snapshot: FollowRoomSnapshot,
): FollowRoomSnapshot {
  return createFollowRoomSnapshot({
    audienceNavigationMode: room.audienceNavigationMode,
    currentItem: snapshot.currentItem,
    generatedAt: snapshot.generatedAt,
    revision: snapshot.revision,
    roomId: room.id,
    stripItems: snapshot.stripItems,
  })
}

function extendRoomExpiry(
  room: FollowRoom,
  updatedAt: string,
  roomExpiresAt: string | undefined,
): FollowRoom {
  if (!roomExpiresAt || roomExpiresAt <= room.expiresAt) {
    return room
  }

  return {
    ...room,
    expiresAt: roomExpiresAt,
    updatedAt,
  }
}
