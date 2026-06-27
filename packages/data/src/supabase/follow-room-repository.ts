import {
  createFollowRoom,
  createFollowRoomSnapshot,
  followRoomAudienceNavigationModes,
  normalizeFollowRoomJoinCode,
  validateFollowRoomJoinCode,
} from '@wilayah/domain'
import type {
  FollowRoom,
  FollowRoomAudienceNavigationMode,
  FollowRoomSnapshot,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotStripItem,
  FollowRoomState,
} from '@wilayah/domain'

import type {
  CloudFollowRoomAudienceSnapshotReadResult,
  CloudFollowRoomRepository,
  CloudFollowRoomSnapshotPublishInput,
  CloudFollowRoomStartInput,
} from '../cloud/follow-room-repositories'
import { CloudFollowRoomRepositoryError } from '../cloud/follow-room-repositories'

type FollowRoomTableName =
  | 'follow_rooms'
  | 'follow_room_snapshots'
  | 'follow_room_state'

interface SupabaseSingleResult {
  data: unknown
  error: SupabaseErrorLike | null
}

interface SupabaseErrorLike extends Error {
  code?: string
}

interface SupabaseSingleQuery {
  single(): Promise<SupabaseSingleResult>
}

interface SupabaseMutation {
  select(columns: string): SupabaseSingleQuery
}

interface SupabaseUpdateMutation {
  eq(column: string, value: string): SupabaseUpdateMutation
  select(columns: string): SupabaseSingleQuery
}

interface SupabaseTable {
  insert(row: Record<string, unknown>): SupabaseMutation
  update(row: Record<string, unknown>): SupabaseUpdateMutation
  upsert(
    row: Record<string, unknown>,
    options?: { onConflict?: string },
  ): SupabaseMutation
}

export interface SupabaseFollowRoomClient {
  from(table: FollowRoomTableName): SupabaseTable
  rpc(
    fn: 'publish_follow_room_snapshot' | 'read_follow_room_snapshot_by_code',
    args: Record<string, unknown>,
  ): SupabaseSingleQuery
}

export interface SupabaseFollowRoomRepositoryOptions {
  hashJoinCode?: (normalizedJoinCode: string) => Promise<string>
  nowIso?: () => string
}

interface FollowRoomCrypto {
  subtle?: {
    digest(algorithm: string, data: Uint8Array): Promise<ArrayBuffer>
  }
}

interface FollowRoomTextEncoder {
  encode(input: string): Uint8Array
}

interface FollowRoomTextEncoderConstructor {
  new (): FollowRoomTextEncoder
}

export interface FollowRoomRow {
  id: string
  workspace_id: string | null
  program_id: string | null
  created_by_user_id: string
  status: string
  audience_navigation_mode: string
  expires_at: string
  ended_at: string | null
  created_at: string
  updated_at: string
}

export interface FollowRoomStateRow {
  room_id: string
  revision: number
  current_content_id: string
  presenter_mode: string
  current_playlist_entry_id: string | null
  current_program_section_id: string | null
  current_program_entry_id: string | null
  updated_by_user_id: string
  updated_at: string
}

export interface FollowRoomSnapshotRow {
  room_id: string
  revision: number
  audience_navigation_mode: string
  current_item_payload: unknown
  strip_items_payload: unknown
  generated_at: string
}

export interface FollowRoomSnapshotRpcRow {
  status: CloudFollowRoomAudienceSnapshotReadResult['status']
  room_id: string | null
  revision: number | null
  audience_navigation_mode: string | null
  current_item_payload: unknown
  strip_items_payload: unknown
  generated_at: string | null
}

export interface FollowRoomPublishedSnapshotRpcRow {
  room_id: string
  workspace_id: string | null
  program_id: string | null
  created_by_user_id: string
  status: string
  room_audience_navigation_mode: string
  expires_at: string
  ended_at: string | null
  created_at: string
  updated_at: string
  revision: number
  current_content_id: string
  presenter_mode: string
  current_playlist_entry_id: string | null
  current_program_section_id: string | null
  current_program_entry_id: string | null
  updated_by_user_id: string
  state_updated_at: string
  snapshot_audience_navigation_mode: string
  current_item_payload: unknown
  strip_items_payload: unknown
  generated_at: string
}

const followRoomColumns = [
  'id',
  'workspace_id',
  'program_id',
  'created_by_user_id',
  'status',
  'audience_navigation_mode',
  'expires_at',
  'ended_at',
  'created_at',
  'updated_at',
].join(', ')

export function createSupabaseFollowRoomRepository(
  client: SupabaseFollowRoomClient,
  options: SupabaseFollowRoomRepositoryOptions = {},
): CloudFollowRoomRepository {
  const hashJoinCode = options.hashJoinCode ?? hashFollowRoomJoinCode
  const nowIso = options.nowIso ?? (() => new Date().toISOString())

  return {
    async startRoom(input) {
      const joinCode = normalizeAndAssertJoinCode(input.joinCode)
      const roomCodeHash = await hashJoinCode(joinCode)
      const row = await mutateOne<FollowRoomRow>(
        client
          .from('follow_rooms')
          .insert(followRoomStartInputToInsertRow(input, roomCodeHash))
          .select(followRoomColumns),
        mapStartRoomMutationError,
      )

      return {
        joinCode,
        room: followRoomRowToRoom(row),
      }
    },

    async endRoom(input) {
      const row = await mutateOne<FollowRoomRow>(
        client
          .from('follow_rooms')
          .update({
            ended_at: input.endedAt,
            status: 'ended',
          })
          .eq('id', input.roomId)
          .select(followRoomColumns),
        mapRoomMutationError,
      )

      return followRoomRowToRoom(row)
    },

    async publishSnapshot(input) {
      const snapshotMismatchError = getSnapshotStateMismatchError(input)

      if (snapshotMismatchError) {
        throw snapshotMismatchError
      }

      const row = await mutateOne<FollowRoomPublishedSnapshotRpcRow>(
        client.rpc(
          'publish_follow_room_snapshot',
          followRoomSnapshotPublishInputToRpcArgs(input, nowIso()),
        ),
        mapPublishSnapshotError,
      )

      return followRoomPublishedSnapshotRpcRowToResult(row)
    },

    async readAudienceSnapshot(input) {
      const joinCode = normalizeFollowRoomJoinCode(input.joinCode)
      const errors = validateFollowRoomJoinCode(joinCode)

      if (errors.length > 0) {
        return { status: 'invalid_code' as const }
      }

      const roomCodeHash = await hashJoinCode(joinCode)
      const row = await mutateOne<FollowRoomSnapshotRpcRow>(
        client.rpc('read_follow_room_snapshot_by_code', {
          p_now: input.nowIso,
          p_room_code_hash: roomCodeHash,
        }),
      )

      return followRoomSnapshotRpcRowToReadResult(row)
    },
  }
}

export async function hashFollowRoomJoinCode(joinCode: string): Promise<string> {
  const normalizedJoinCode = normalizeAndAssertJoinCode(joinCode)
  const cryptoApi = (globalThis as { crypto?: FollowRoomCrypto }).crypto?.subtle
  const TextEncoderCtor = (
    globalThis as { TextEncoder?: FollowRoomTextEncoderConstructor }
  ).TextEncoder

  if (!cryptoApi || !TextEncoderCtor) {
    throw new CloudFollowRoomRepositoryError(
      'invalid_join_code',
      'Follow room join-code hashing requires Web Crypto.',
    )
  }

  const digest = await cryptoApi.digest(
    'SHA-256',
    new TextEncoderCtor().encode(normalizedJoinCode),
  )

  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')
}

export function followRoomStartInputToInsertRow(
  input: CloudFollowRoomStartInput,
  roomCodeHash: string,
): Record<string, unknown> {
  const audienceNavigationModeError = getAudienceNavigationModeError(
    input.audienceNavigationMode,
  )

  if (audienceNavigationModeError) {
    throw audienceNavigationModeError
  }

  return withoutUndefined({
    id: input.id,
    audience_navigation_mode: input.audienceNavigationMode,
    created_at: input.createdAt,
    created_by_user_id: input.createdByUserId,
    expires_at: input.expiresAt,
    program_id: input.programId,
    room_code_hash: roomCodeHash,
    workspace_id: input.workspaceId,
  })
}

export function followRoomRowToRoom(row: FollowRoomRow): FollowRoom {
  return createFollowRoom({
    id: row.id,
    audienceNavigationMode: row.audience_navigation_mode as FollowRoomAudienceNavigationMode,
    createdAt: row.created_at,
    createdByUserId: row.created_by_user_id,
    expiresAt: row.expires_at,
    status: row.status as FollowRoom['status'],
    updatedAt: row.updated_at,
    ...(row.ended_at ? { endedAt: row.ended_at } : {}),
    ...(row.program_id ? { programId: row.program_id } : {}),
    ...(row.workspace_id ? { workspaceId: row.workspace_id } : {}),
  })
}

export function followRoomStateToUpsertRow(
  state: FollowRoomState,
): Record<string, unknown> {
  return withoutUndefined({
    room_id: state.roomId,
    revision: state.revision,
    current_content_id: state.currentContentId,
    presenter_mode: state.presenterMode,
    current_playlist_entry_id: state.currentPlaylistEntryId,
    current_program_section_id: state.currentProgramSectionId,
    current_program_entry_id: state.currentProgramEntryId,
    updated_by_user_id: state.updatedByUserId,
    updated_at: state.updatedAt,
  })
}

export function followRoomStateRowToState(row: FollowRoomStateRow): FollowRoomState {
  return {
    roomId: row.room_id,
    revision: row.revision,
    currentContentId: row.current_content_id,
    presenterMode: row.presenter_mode as FollowRoomState['presenterMode'],
    updatedAt: row.updated_at,
    updatedByUserId: row.updated_by_user_id,
    ...(row.current_playlist_entry_id
      ? { currentPlaylistEntryId: row.current_playlist_entry_id }
      : {}),
    ...(row.current_program_entry_id
      ? { currentProgramEntryId: row.current_program_entry_id }
      : {}),
    ...(row.current_program_section_id
      ? { currentProgramSectionId: row.current_program_section_id }
      : {}),
  }
}

export function followRoomSnapshotToUpsertRow(
  snapshot: FollowRoomSnapshot,
): Record<string, unknown> {
  return {
    room_id: snapshot.roomId,
    revision: snapshot.revision,
    audience_navigation_mode: snapshot.audienceNavigationMode,
    current_item_payload: snapshot.currentItem,
    strip_items_payload: snapshot.stripItems,
    generated_at: snapshot.generatedAt,
  }
}

export function followRoomSnapshotPublishInputToRpcArgs(
  input: CloudFollowRoomSnapshotPublishInput,
  fallbackUpdatedAt: string,
): Record<string, unknown> {
  return withoutUndefined({
    p_current_content_id: input.state.currentContentId,
    p_current_item_payload: input.snapshot.currentItem,
    p_current_playlist_entry_id: input.state.currentPlaylistEntryId,
    p_current_program_entry_id: input.state.currentProgramEntryId,
    p_current_program_section_id: input.state.currentProgramSectionId,
    p_expires_at: input.roomExpiresAt,
    p_generated_at: input.snapshot.generatedAt,
    p_presenter_mode: input.state.presenterMode,
    p_revision: input.state.revision,
    p_room_id: input.state.roomId,
    p_strip_items_payload: input.snapshot.stripItems,
    p_updated_at: input.state.updatedAt || fallbackUpdatedAt,
  })
}

export function followRoomSnapshotRowToSnapshot(
  row: FollowRoomSnapshotRow,
): FollowRoomSnapshot {
  return createFollowRoomSnapshot({
    roomId: row.room_id,
    revision: row.revision,
    audienceNavigationMode:
      row.audience_navigation_mode as FollowRoomAudienceNavigationMode,
    currentItem: row.current_item_payload as FollowRoomSnapshotItem,
    generatedAt: row.generated_at,
    stripItems: Array.isArray(row.strip_items_payload)
      ? (row.strip_items_payload as readonly FollowRoomSnapshotStripItem[])
      : [],
  })
}

export function followRoomSnapshotRpcRowToReadResult(
  row: FollowRoomSnapshotRpcRow,
): CloudFollowRoomAudienceSnapshotReadResult {
  if (row.status !== 'found') {
    return { status: row.status }
  }

  if (
    !row.room_id ||
    row.revision === null ||
    !row.audience_navigation_mode ||
    !row.current_item_payload ||
    !row.generated_at
  ) {
    throw new CloudFollowRoomRepositoryError(
      'room_snapshot_mismatch',
      'Follow room snapshot RPC returned an incomplete found row.',
    )
  }

  return {
    status: 'found',
    roomId: row.room_id,
    snapshot: followRoomSnapshotRowToSnapshot({
      audience_navigation_mode: row.audience_navigation_mode,
      current_item_payload: row.current_item_payload,
      generated_at: row.generated_at,
      revision: row.revision,
      room_id: row.room_id,
      strip_items_payload: row.strip_items_payload ?? [],
    }),
  }
}

export function followRoomPublishedSnapshotRpcRowToResult(
  row: FollowRoomPublishedSnapshotRpcRow,
): {
  room: FollowRoom
  snapshot: FollowRoomSnapshot
  state: FollowRoomState
} {
  return {
    room: followRoomRowToRoom({
      audience_navigation_mode: row.room_audience_navigation_mode,
      created_at: row.created_at,
      created_by_user_id: row.created_by_user_id,
      ended_at: row.ended_at,
      expires_at: row.expires_at,
      id: row.room_id,
      program_id: row.program_id,
      status: row.status,
      updated_at: row.updated_at,
      workspace_id: row.workspace_id,
    }),
    snapshot: followRoomSnapshotRowToSnapshot({
      audience_navigation_mode: row.snapshot_audience_navigation_mode,
      current_item_payload: row.current_item_payload,
      generated_at: row.generated_at,
      revision: row.revision,
      room_id: row.room_id,
      strip_items_payload: row.strip_items_payload,
    }),
    state: followRoomStateRowToState({
      current_content_id: row.current_content_id,
      current_playlist_entry_id: row.current_playlist_entry_id,
      current_program_entry_id: row.current_program_entry_id,
      current_program_section_id: row.current_program_section_id,
      presenter_mode: row.presenter_mode,
      revision: row.revision,
      room_id: row.room_id,
      updated_at: row.state_updated_at,
      updated_by_user_id: row.updated_by_user_id,
    }),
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

function getSnapshotStateMismatchError({
  snapshot,
  state,
}: CloudFollowRoomSnapshotPublishInput): CloudFollowRoomRepositoryError | null {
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
  const normalizedJoinCode = normalizeFollowRoomJoinCode(joinCode)
  const errors = validateFollowRoomJoinCode(normalizedJoinCode)

  if (errors.length > 0) {
    throw new CloudFollowRoomRepositoryError('invalid_join_code', errors.join(' '))
  }

  return normalizedJoinCode
}

async function mutateOne<TRow>(
  query: SupabaseSingleQuery,
  mapError?: (error: SupabaseErrorLike) => Error,
): Promise<TRow> {
  const { data, error } = await query.single()

  if (error) {
    throw mapError?.(error) ?? error
  }

  return data as TRow
}

function mapStartRoomMutationError(error: SupabaseErrorLike): Error {
  if (error.code === '23505') {
    return new CloudFollowRoomRepositoryError(
      'duplicate_join_code',
      'Follow room join code is already in use.',
    )
  }

  return mapRoomMutationError(error)
}

function mapRoomMutationError(error: SupabaseErrorLike): Error {
  if (error.code === 'PGRST116') {
    return new CloudFollowRoomRepositoryError(
      'room_not_found',
      'Follow room was not found.',
    )
  }

  if (error.code === '42501') {
    return new CloudFollowRoomRepositoryError(
      'room_not_active',
      'Follow room is not active.',
    )
  }

  return error
}

function mapPublishSnapshotError(error: SupabaseErrorLike): Error {
  if (error.code === 'P0002') {
    return new CloudFollowRoomRepositoryError(
      'room_not_found',
      'Follow room was not found.',
    )
  }

  if (error.code === '42501') {
    return new CloudFollowRoomRepositoryError(
      'room_not_active',
      'Follow room is not active.',
    )
  }

  if (error.message.toLowerCase().includes('stale')) {
    return new CloudFollowRoomRepositoryError('stale_revision', error.message)
  }

  if (error.message.toLowerCase().includes('current item')) {
    return new CloudFollowRoomRepositoryError(
      'room_snapshot_mismatch',
      error.message,
    )
  }

  return error
}

function withoutUndefined(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).filter(([, value]) => value !== undefined),
  )
}
