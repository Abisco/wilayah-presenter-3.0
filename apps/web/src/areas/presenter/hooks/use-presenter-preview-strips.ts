import { useMemo } from 'react'

import { buildFollowRoomPreviewStrip } from '../services'
import type {
  PresenterPreviewStrip,
  PresenterSessionState,
  SourceBrowseContentLibrary,
} from '../services'

export interface PresenterPreviewStripWindow {
  afterCount: number
  beforeCount: number
}

/** The follow room strip follows what is on air, whatever the console has selected. */
export function usePresenterPreviewStrips(input: {
  contentLibrary: SourceBrowseContentLibrary
  state: PresenterSessionState
  stripWindow: PresenterPreviewStripWindow
}): { followRoomPreviewStrip: PresenterPreviewStrip } {
  const { contentLibrary, state, stripWindow } = input

  return useMemo(
    () => ({
      followRoomPreviewStrip: buildFollowRoomPreviewStrip({
        afterCount: stripWindow.afterCount,
        beforeCount: stripWindow.beforeCount,
        contentLibrary,
        state,
      }),
    }),
    [contentLibrary, state, stripWindow],
  )
}
