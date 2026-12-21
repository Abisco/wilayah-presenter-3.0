import { useMemo } from 'react'

import { buildFollowRoomPreviewStrip, buildPresenterPreviewStrip } from '../services'
import type {
  PresenterPreviewStrip,
  PresenterSessionState,
  SourceBrowseContentLibrary,
} from '../services'

export interface PresenterPreviewStripWindow {
  afterCount: number
  beforeCount: number
}

/** The console strip follows the selection; the follow room strip follows what is on air. */
export function usePresenterPreviewStrips(input: {
  contentLibrary: SourceBrowseContentLibrary
  state: PresenterSessionState
  stripWindow: PresenterPreviewStripWindow
}): {
  previewStrip: PresenterPreviewStrip
  followRoomPreviewStrip: PresenterPreviewStrip
} {
  const { contentLibrary, state, stripWindow } = input

  return useMemo(() => {
    const stripInput = {
      afterCount: stripWindow.afterCount,
      beforeCount: stripWindow.beforeCount,
      contentLibrary,
      state,
    }

    return {
      previewStrip: buildPresenterPreviewStrip(stripInput),
      followRoomPreviewStrip: buildFollowRoomPreviewStrip(stripInput),
    }
  }, [contentLibrary, state, stripWindow])
}
