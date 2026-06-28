import type { CloudFollowRoomSnapshotPublishInput } from '@wilayah/data/browser'
import { createFollowRoomSnapshot } from '@wilayah/domain'
import type {
  ContentItem,
  FollowRoomAudienceNavigationMode,
  FollowRoomPresenterMode,
  FollowRoomSnapshotItem,
  FollowRoomSnapshotStripItem,
  FollowRoomSnapshotSegment,
} from '@wilayah/domain'

import type { PresenterPreviewStrip } from './presenter-preview-strip'
import type { PresenterSessionState } from './presenter-state'

const followRoomJoinCodeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const defaultFollowRoomJoinCodeLength = 6

export interface GenerateFollowRoomJoinCodeInput {
  crypto?: Pick<Crypto, 'getRandomValues'>
  length?: number
  random?: () => number
}

export interface CreateFollowRoomPublishInputInput {
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  content: ContentItem
  presenterState: PresenterSessionState
  previewStrip: PresenterPreviewStrip
  revision: number
  roomExpiresAt?: string
  roomId: string
  updatedAt: string
  updatedByUserId: string
}

export interface CreateFollowRoomPublishKeyInput {
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  content: ContentItem
  presenterState: PresenterSessionState
  previewStrip: PresenterPreviewStrip
}

export function generateFollowRoomJoinCode(
  input: GenerateFollowRoomJoinCodeInput = {},
): string {
  const length = input.length ?? defaultFollowRoomJoinCodeLength
  const indexes = getRandomIndexes({
    crypto: input.crypto ?? globalThis.crypto,
    length,
    max: followRoomJoinCodeAlphabet.length,
    random: input.random ?? Math.random,
  })

  return indexes
    .map((index) => followRoomJoinCodeAlphabet[index])
    .filter((character): character is string => Boolean(character))
    .join('')
}

export function createFollowRoomPublishInput({
  audienceNavigationMode,
  content,
  presenterState,
  previewStrip,
  revision,
  roomExpiresAt,
  roomId,
  updatedAt,
  updatedByUserId,
}: CreateFollowRoomPublishInputInput): CloudFollowRoomSnapshotPublishInput {
  return {
    ...(roomExpiresAt ? { roomExpiresAt } : {}),
    state: {
      roomId,
      revision,
      currentContentId: content.id,
      presenterMode: getFollowRoomPresenterMode(presenterState),
      updatedAt,
      updatedByUserId,
      ...getCurrentPlaylistEntryId(presenterState),
    },
    snapshot: createFollowRoomSnapshot({
      roomId,
      revision,
      audienceNavigationMode,
      currentItem: contentItemToSnapshotItem(content),
      generatedAt: updatedAt,
      stripItems:
        audienceNavigationMode === 'browse_allowed'
          ? previewStrip.items.map(previewStripItemToFollowRoomStripItem)
          : [],
    }),
  }
}

export function createFollowRoomPublishKey({
  audienceNavigationMode,
  content,
  presenterState,
  previewStrip,
}: CreateFollowRoomPublishKeyInput): string {
  return JSON.stringify({
    audienceNavigationMode,
    contentId: content.id,
    contentUpdatedAt: content.updatedAt,
    mode: presenterState.mode,
    selectedContentId: presenterState.selectedContentId,
    activeIndex: presenterState.activeIndex,
    activeQueueEntryId:
      presenterState.mode === 'playlist'
        ? presenterState.queue[presenterState.activeIndex]?.id
        : null,
    stripItems:
      audienceNavigationMode === 'browse_allowed'
        ? previewStrip.items.map((item) => ({
            id: item.id,
            contentId: item.contentId,
            contentUpdatedAt: item.content?.updatedAt ?? null,
            current: item.current,
            sourceLabel: item.sourceLabel,
            summary: item.summary,
            title: item.title,
          }))
        : [],
  })
}

function getRandomIndexes({
  crypto,
  length,
  max,
  random,
}: {
  crypto?: Pick<Crypto, 'getRandomValues'>
  length: number
  max: number
  random: () => number
}): number[] {
  if (crypto) {
    const values = new Uint32Array(length)
    crypto.getRandomValues(values)

    return [...values].map((value) => value % max)
  }

  return Array.from({ length }, () => Math.floor(random() * max))
}

function getFollowRoomPresenterMode(
  state: PresenterSessionState,
): FollowRoomPresenterMode {
  return state.mode === 'playlist' ? 'playlist' : 'source_browse'
}

function getCurrentPlaylistEntryId(
  state: PresenterSessionState,
): { currentPlaylistEntryId: string } | Record<string, never> {
  if (state.mode !== 'playlist') {
    return {}
  }

  const entryId = state.queue[state.activeIndex]?.id

  return entryId ? { currentPlaylistEntryId: entryId } : {}
}

function contentItemToSnapshotItem(content: ContentItem): FollowRoomSnapshotItem {
  return {
    contentId: content.id,
    kind: content.kind,
    title: content.title,
    sourceLabel: content.source.label,
    segments: content.segments.map(textSegmentToSnapshotSegment),
  }
}

function textSegmentToSnapshotSegment(
  segment: ContentItem['segments'][number],
): FollowRoomSnapshotSegment {
  return {
    id: segment.id,
    role: segment.role,
    text: segment.text,
    language: segment.language,
    direction: segment.direction,
  }
}

function previewStripItemToFollowRoomStripItem(
  item: PresenterPreviewStrip['items'][number],
): FollowRoomSnapshotStripItem {
  return {
    id: item.id,
    contentId: item.contentId,
    title: item.title,
    sourceLabel: item.sourceLabel,
    summary: item.summary,
    current: item.current,
    ...(item.content ? { item: contentItemToSnapshotItem(item.content) } : {}),
  }
}
