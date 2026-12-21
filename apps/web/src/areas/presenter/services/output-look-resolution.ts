import {
  getActivePlaylistEntry,
  updatePresenterDisplaySettings,
  withoutTemporaryOutputLook,
} from './presenter-state'
import type { OutputLookKind } from '@wilayah/domain'
import type { PresenterSessionState } from './presenter-state'

/** Who chose the look on air: the operator, a present-now item, or a playlist entry. */
export type OutputLookSource = 'operator' | 'present-now' | 'playlist-entry'

export interface OnAirOutputLook {
  look: OutputLookKind
  source: OutputLookSource
}

/** `display.outputLook` stays the operator's layout; content looks are layered on top. */
export function resolveOnAirOutputLook(state: PresenterSessionState): OnAirOutputLook {
  const playlistEntry = getActivePlaylistEntry(state)

  if (playlistEntry?.outputLookOverride) {
    return { look: playlistEntry.outputLookOverride, source: 'playlist-entry' }
  }

  if (state.mode === 'source-browse' && state.temporaryOutputLook) {
    return { look: state.temporaryOutputLook, source: 'present-now' }
  }

  return { look: state.display.outputLook, source: 'operator' }
}

/** The state to render, with the look on air in `display.outputLook`. Never persist it. */
export function getOnAirPresenterState(
  state: PresenterSessionState,
): PresenterSessionState {
  const { look } = resolveOnAirOutputLook(state)

  if (look === state.display.outputLook) {
    return state
  }

  return { ...state, display: { ...state.display, outputLook: look } }
}

/** The operator's pick wins: it also drops the live item's own look, for that item only. */
export function setOperatorOutputLook(
  state: PresenterSessionState,
  look: OutputLookKind,
): PresenterSessionState {
  const rest = withoutTemporaryOutputLook(state)
  const withoutItemLook: PresenterSessionState = {
    ...rest,
    queue: rest.queue.map((entry, index) => {
      if (index !== state.activeIndex || state.mode !== 'playlist') {
        return entry
      }

      const entryWithoutLook = { ...entry }
      delete entryWithoutLook.outputLookOverride

      return entryWithoutLook
    }),
  }

  return updatePresenterDisplaySettings(withoutItemLook, { outputLook: look })
}

/** Options for presenting content that follows the live item, such as a deck chorus. */
export interface PresentNowOptions {
  outputLookOverride?: OutputLookKind
}

/** Only a look the content itself asked for follows along; the operator's layout never needs pinning. */
export function keepOnAirLook(state: PresenterSessionState): PresentNowOptions {
  const onAir = resolveOnAirOutputLook(state)

  return onAir.source === 'operator' ? {} : { outputLookOverride: onAir.look }
}
