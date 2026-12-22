import { useMemo } from 'react'

import type { ContentItem, FollowRoomAudienceNavigationMode } from '@wilayah/domain'

import { createFollowRoomPublishKey, resolveFollowRoomPublishContent } from '../services'
import type { PresenterPreviewStrip, PresenterSessionState } from '../services'

interface UseFollowRoomPublishKeyInput {
  audienceNavigationMode: FollowRoomAudienceNavigationMode
  liveContent: ContentItem | null
  presenterState: PresenterSessionState
  previewStrip: PresenterPreviewStrip
}

/** What the follow room publishes for, and the key that says when it must republish. */
export function useFollowRoomPublishKey({
  audienceNavigationMode,
  liveContent,
  presenterState,
  previewStrip,
}: UseFollowRoomPublishKeyInput): { content: ContentItem | null; key: string } {
  const content = useMemo(
    () => resolveFollowRoomPublishContent(liveContent, presenterState),
    [liveContent, presenterState],
  )
  const key = useMemo(
    () =>
      content
        ? createFollowRoomPublishKey({
            audienceNavigationMode,
            content,
            presenterState,
            previewStrip,
          })
        : '',
    [audienceNavigationMode, content, presenterState, previewStrip],
  )

  return { content, key }
}
