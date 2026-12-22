import type { ContentKind, SegmentRole, TextDirection } from './index'

export const followRoomStatuses = ['active', 'ended', 'expired'] as const

export type FollowRoomStatus = (typeof followRoomStatuses)[number]

export const followRoomAudienceNavigationModes = ['live_only', 'browse_allowed'] as const

export type FollowRoomAudienceNavigationMode =
  (typeof followRoomAudienceNavigationModes)[number]

export const followRoomPresenterModes = ['source_browse', 'playlist', 'program'] as const

export type FollowRoomPresenterMode = (typeof followRoomPresenterModes)[number]

export const followRoomAudienceStates = ['live', 'detached'] as const

export type FollowRoomAudienceState = (typeof followRoomAudienceStates)[number]

export interface FollowRoom {
  id: string
  createdByUserId: string
  status: FollowRoomStatus
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  createdAt: string
  updatedAt: string
  expiresAt: string
  endedAt?: string
  programId?: string
  workspaceId?: string
}

export interface FollowRoomState {
  roomId: string
  revision: number
  currentContentId: string
  presenterMode: FollowRoomPresenterMode
  updatedByUserId: string
  updatedAt: string
  currentPlaylistEntryId?: string
  currentProgramSectionId?: string
  currentProgramEntryId?: string
}

export interface FollowRoomSnapshotSegment {
  id: string
  role: SegmentRole
  text: string
  language: string
  direction: TextDirection
}

export interface FollowRoomSnapshotItem {
  contentId: string
  kind: ContentKind
  title: string
  sourceLabel: string
  segments: readonly FollowRoomSnapshotSegment[]
  /**
   * The operator blanked the output. The item carries no text, only the id the
   * room state points at, so a device shows blank and never a stale slide.
   */
  blanked?: true
}

export interface FollowRoomSnapshotStripItem {
  id: string
  contentId: string
  title: string
  sourceLabel: string
  summary: string
  current: boolean
  item?: FollowRoomSnapshotItem
  /** Row for the blanked live content: no text at all, but id and order stay so the strip works. */
  blanked?: true
}

export interface FollowRoomSnapshot {
  roomId: string
  revision: number
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  currentItem: FollowRoomSnapshotItem
  generatedAt: string
  stripItems: readonly FollowRoomSnapshotStripItem[]
}

export interface CreateFollowRoomSnapshotInput {
  roomId: string
  revision: number
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  currentItem: FollowRoomSnapshotItem
  generatedAt: string
  stripItems?: readonly FollowRoomSnapshotStripItem[]
}

export interface FollowRoomAudienceViewState {
  state: FollowRoomAudienceState
  contentId: string
  item: FollowRoomSnapshotItem
  canDetach: boolean
  canGoLive: boolean
  visibleStripItems: readonly FollowRoomSnapshotStripItem[]
}

const followRoomJoinCodePattern = /^[A-HJ-NP-Z2-9]{6,10}$/

export function createFollowRoom(
  input: Omit<FollowRoom, 'status' | 'updatedAt'> & {
    status?: FollowRoomStatus
    updatedAt?: string
  },
): FollowRoom {
  return {
    id: input.id,
    createdByUserId: input.createdByUserId,
    status: input.status ?? 'active',
    audienceNavigationMode: input.audienceNavigationMode,
    createdAt: input.createdAt,
    updatedAt: input.updatedAt ?? input.createdAt,
    expiresAt: input.expiresAt,
    ...(input.endedAt ? { endedAt: input.endedAt } : {}),
    ...(input.programId ? { programId: input.programId } : {}),
    ...(input.workspaceId ? { workspaceId: input.workspaceId } : {}),
  }
}

export function endFollowRoom(room: FollowRoom, endedAt: string): FollowRoom {
  return {
    ...room,
    status: 'ended',
    endedAt,
    updatedAt: endedAt,
  }
}

export function expireFollowRoom(room: FollowRoom, expiredAt: string): FollowRoom {
  return {
    ...room,
    status: 'expired',
    updatedAt: expiredAt,
  }
}

export function isFollowRoomReadable(room: FollowRoom, nowIso: string): boolean {
  return room.status === 'active' && room.expiresAt > nowIso
}

export function normalizeFollowRoomJoinCode(value: string): string {
  return value.replace(/[\s-]+/g, '').toUpperCase()
}

export function validateFollowRoomJoinCode(value: string): readonly string[] {
  const code = normalizeFollowRoomJoinCode(value)
  const errors: string[] = []

  if (code.length < 6 || code.length > 10) {
    errors.push('Follow room codes must be 6 to 10 characters.')
  }

  if (!followRoomJoinCodePattern.test(code)) {
    errors.push(
      'Follow room codes may use non-ambiguous uppercase letters and digits 2-9.',
    )
  }

  return errors
}

export function createFollowRoomSnapshot({
  audienceNavigationMode,
  currentItem,
  generatedAt,
  revision,
  roomId,
  stripItems = [],
}: CreateFollowRoomSnapshotInput): FollowRoomSnapshot {
  return {
    roomId,
    revision,
    audienceNavigationMode,
    currentItem: copyFollowRoomSnapshotItem(currentItem),
    generatedAt,
    stripItems:
      audienceNavigationMode === 'live_only'
        ? []
        : stripItems.map(sanitizeFollowRoomStripItem),
  }
}

export function createFollowRoomAudienceViewState({
  detachedContentId,
  snapshot,
}: {
  detachedContentId?: string
  snapshot: FollowRoomSnapshot
}): FollowRoomAudienceViewState {
  if (snapshot.audienceNavigationMode === 'live_only') {
    return {
      state: 'live',
      canDetach: false,
      canGoLive: false,
      contentId: snapshot.currentItem.contentId,
      item: snapshot.currentItem,
      visibleStripItems: [],
    }
  }

  // A strip copy of the current item still holds its text, so it can never stand in for a blank.
  const detachedItem =
    detachedContentId && detachedContentId !== snapshot.currentItem.contentId
      ? snapshot.stripItems.find((item) => item.contentId === detachedContentId)
      : undefined
  const visibleItem = detachedItem?.item ?? snapshot.currentItem
  const contentId = visibleItem.contentId
  const detached = contentId !== snapshot.currentItem.contentId

  return {
    state: detached ? 'detached' : 'live',
    canDetach: snapshot.stripItems.some(
      (item) => item.item && item.contentId !== snapshot.currentItem.contentId,
    ),
    canGoLive: detached,
    contentId,
    item: visibleItem,
    visibleStripItems: snapshot.stripItems,
  }
}

function sanitizeFollowRoomStripItem(
  item: FollowRoomSnapshotStripItem,
): FollowRoomSnapshotStripItem {
  if (item.blanked) {
    // A blanked row has no text and no readable item, whatever a hostile or older payload carried.
    return {
      id: item.id,
      contentId: item.contentId,
      title: '',
      sourceLabel: '',
      summary: '',
      current: item.current,
      blanked: true as const,
    }
  }

  const readableItem =
    item.item?.contentId === item.contentId ? copyFollowRoomSnapshotItem(item.item) : null

  return {
    id: item.id,
    contentId: item.contentId,
    title: item.title,
    sourceLabel: item.sourceLabel,
    summary: item.summary,
    current: item.current,
    ...(readableItem ? { item: readableItem } : {}),
  }
}

/**
 * The one copy every snapshot goes through, realtime parse and database read alike,
 * so a blanked item is text-free here whatever the payload carried.
 */
function copyFollowRoomSnapshotItem(
  item: FollowRoomSnapshotItem,
): FollowRoomSnapshotItem {
  if (item.blanked) {
    return {
      contentId: item.contentId,
      kind: item.kind,
      title: '',
      sourceLabel: '',
      segments: [],
      blanked: true as const,
    }
  }

  return {
    contentId: item.contentId,
    kind: item.kind,
    title: item.title,
    sourceLabel: item.sourceLabel,
    segments: item.segments.map((segment) => ({
      id: segment.id,
      role: segment.role,
      text: segment.text,
      language: segment.language,
      direction: segment.direction,
    })),
  }
}
