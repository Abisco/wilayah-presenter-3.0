import type { ContentItem } from '@wilayah/domain'

import type { ResolvePresenterContent } from './presenter-content-snapshots'
import type { PresenterSessionState } from './presenter-state'

export type PresenterLiveGuard = (content: ContentItem) => string | null

// If an action would move live to blocked content, live and blanking stay and only the selection moves.
export function refuseBlockedLive(
  current: PresenterSessionState,
  next: PresenterSessionState,
  resolveContent: ResolvePresenterContent,
  guard: PresenterLiveGuard | undefined,
): PresenterSessionState {
  const live = next.live

  if (!guard || !live || live.contentId === current.live?.contentId) {
    return next
  }

  const content = resolveContent(live.contentId, live.contentSnapshot)

  if (!content || !guard(content)) {
    return next
  }

  return { ...next, live: current.live, blanked: current.blanked }
}
