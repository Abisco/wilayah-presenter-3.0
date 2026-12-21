import { useMemo } from 'react'

import { buildPresenterPreviewStrip, getLivePresenterView } from '../services'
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
}): { previewStrip: PresenterPreviewStrip; followRoomPreviewStrip: PresenterPreviewStrip } {
  const { contentLibrary, state, stripWindow } = input

  return useMemo(() => {
    const build = (stripState: PresenterSessionState) =>
      buildPresenterPreviewStrip({
        afterCount: stripWindow.afterCount,
        beforeCount: stripWindow.beforeCount,
        contentLibrary,
        state: stripState,
      })

    return {
      previewStrip: build(state),
      followRoomPreviewStrip: build(getLivePresenterView(state)),
    }
  }, [contentLibrary, state, stripWindow])
}
