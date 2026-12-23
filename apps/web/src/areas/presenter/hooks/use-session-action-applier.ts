import { useCallback } from 'react'

import type { ContentItem } from '@wilayah/domain'

import { applyPresenterSessionAction, getPresenterContentItem } from '../services'
import type {
  PresenterLiveGuard,
  PresenterSessionAction,
  PresenterSessionState,
} from '../services'
import type { PresenterSessionContentLibrary } from './use-presenter-session'

/** The session reducer with the content library and the live guard bound in. */
export function useSessionActionApplier(input: {
  contentById: ReadonlyMap<string, ContentItem>
  contentLibrary: PresenterSessionContentLibrary
  liveGuard?: PresenterLiveGuard
}) {
  return useCallback(
    (current: PresenterSessionState, action: PresenterSessionAction) =>
      applyPresenterSessionAction(
        current,
        action,
        (contentId, snapshot) =>
          getPresenterContentItem(
            contentId,
            input.contentLibrary,
            input.contentById,
            snapshot,
          ),
        input.liveGuard,
      ),
    [input.contentById, input.contentLibrary, input.liveGuard],
  )
}
