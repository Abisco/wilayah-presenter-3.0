import {
  contentKinds,
  createFollowRoomSnapshot,
  followRoomAudienceNavigationModes,
} from '@wilayah/domain'
import type {
  FollowRoomSnapshot,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotSegment,
  FollowRoomSnapshotStripItem,
  SegmentRole,
  TextDirection,
} from '@wilayah/domain'

const segmentRoles = [
  'primary',
  'translation',
  'transliteration',
  'instruction',
  'metadata',
  'chorus',
  'response',
] as const satisfies readonly SegmentRole[]
const textDirections = ['ltr', 'rtl', 'auto'] as const satisfies readonly TextDirection[]

export function parseSnapshot(payload: unknown): FollowRoomSnapshot | null {
  const value = readRecord(payload)

  if (!value) {
    return null
  }

  const roomId = readString(value.roomId)
  const revision = readNumber(value.revision)
  const audienceNavigationMode = readLiteral(
    value.audienceNavigationMode,
    followRoomAudienceNavigationModes,
  )
  const currentItem = parseSnapshotItem(value.currentItem)
  const generatedAt = readString(value.generatedAt)
  const stripItems = parseStripItems(value.stripItems)

  if (
    !roomId ||
    revision === null ||
    !audienceNavigationMode ||
    !currentItem ||
    !generatedAt ||
    !stripItems
  ) {
    return null
  }

  if (audienceNavigationMode === 'live_only' && stripItems.length > 0) {
    return null
  }

  return createFollowRoomSnapshot({
    roomId,
    revision,
    audienceNavigationMode,
    currentItem,
    generatedAt,
    stripItems,
  })
}

function parseSnapshotItem(payload: unknown): FollowRoomSnapshotItem | null {
  const value = readRecord(payload)

  if (!value) {
    return null
  }

  const contentId = readString(value.contentId)
  const kind = readLiteral(value.kind, contentKinds)
  const title = readString(value.title)
  const sourceLabel = readString(value.sourceLabel)
  const segments = parseSegments(value.segments)
  // A blanked item carries no text on purpose; only a literal `true` opts out of the
  // strict text checks, so a malformed item is still rejected.
  const blanked = value.blanked === true

  if (!contentId || !kind || title === null || sourceLabel === null || !segments) {
    return null
  }

  if (!blanked && (!title || !sourceLabel)) {
    return null
  }

  return {
    contentId,
    kind,
    title,
    sourceLabel,
    segments,
    ...(blanked ? { blanked: true as const } : {}),
  }
}

function parseSegments(payload: unknown): readonly FollowRoomSnapshotSegment[] | null {
  if (!Array.isArray(payload)) {
    return null
  }

  const segments: FollowRoomSnapshotSegment[] = []

  for (const item of payload) {
    const segment = parseSegment(item)

    if (!segment) {
      return null
    }

    segments.push(segment)
  }

  return segments
}

function parseSegment(payload: unknown): FollowRoomSnapshotSegment | null {
  const value = readRecord(payload)

  if (!value) {
    return null
  }

  const id = readString(value.id)
  const role = readLiteral(value.role, segmentRoles)
  const text = readString(value.text)
  const language = readString(value.language)
  const direction = readLiteral(value.direction, textDirections)

  if (!id || !role || !text || !language || !direction) {
    return null
  }

  return {
    id,
    role,
    text,
    language,
    direction,
  }
}

function parseStripItems(
  payload: unknown,
): readonly FollowRoomSnapshotStripItem[] | null {
  if (!Array.isArray(payload)) {
    return null
  }

  const stripItems: FollowRoomSnapshotStripItem[] = []

  for (const item of payload) {
    const stripItem = parseStripItem(item)

    if (!stripItem) {
      return null
    }

    stripItems.push(stripItem)
  }

  return stripItems
}

function parseStripItem(payload: unknown): FollowRoomSnapshotStripItem | null {
  const value = readRecord(payload)

  if (!value) {
    return null
  }

  const id = readString(value.id)
  const contentId = readString(value.contentId)
  const title = readString(value.title)
  const sourceLabel = readString(value.sourceLabel)
  const summary = readString(value.summary)
  const current = readBoolean(value.current)
  const item = value.item === undefined ? undefined : parseSnapshotItem(value.item)
  // Like a blanked item, a blanked row has no text; only a literal `true` allows that.
  const blanked = value.blanked === true

  if (!id || !contentId || title === null || sourceLabel === null || summary === null) {
    return null
  }

  if (current === null || (!blanked && (!title || !sourceLabel || !summary))) {
    return null
  }

  if (value.item !== undefined && !item) {
    return null
  }

  return {
    id,
    contentId,
    title,
    sourceLabel,
    summary,
    current,
    ...(item ? { item } : {}),
    ...(blanked ? { blanked: true as const } : {}),
  }
}

export function copySnapshotItem(item: FollowRoomSnapshotItem): FollowRoomSnapshotItem {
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
    ...(item.blanked ? { blanked: true as const } : {}),
  }
}

export function copyStripItem(
  item: FollowRoomSnapshotStripItem,
): FollowRoomSnapshotStripItem {
  return {
    id: item.id,
    contentId: item.contentId,
    title: item.title,
    sourceLabel: item.sourceLabel,
    summary: item.summary,
    current: item.current,
    ...(item.item ? { item: copySnapshotItem(item.item) } : {}),
    ...(item.blanked ? { blanked: true as const } : {}),
  }
}

export function readRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  return value as Record<string, unknown>
}

export function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

export function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) ? value : null
}

export function readBoolean(value: unknown): boolean | null {
  return typeof value === 'boolean' ? value : null
}

export function readLiteral<TValue extends string>(
  value: unknown,
  allowedValues: readonly TValue[],
): TValue | null {
  if (typeof value !== 'string') {
    return null
  }

  return allowedValues.includes(value as TValue) ? (value as TValue) : null
}

export function readOptionalStringSpread<TKey extends string>(
  key: TKey,
  value: unknown,
): Partial<Record<TKey, string>> {
  if (value === undefined || value === null) {
    return {}
  }

  return typeof value === 'string'
    ? ({ [key]: value } as Partial<Record<TKey, string>>)
    : {}
}
