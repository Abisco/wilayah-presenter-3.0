import { getActivePlaylistEntry, updatePresenterDisplaySettings } from './presenter-state'
import type { OutputLookKind } from '@wilayah/domain'
import type {
  PresenterLivePointer,
  PresenterQueueEntry,
  PresenterSessionState,
} from './presenter-state'

/** Who chose the look on air: the operator, a present-now item, or a playlist entry. */
export type OutputLookSource = 'operator' | 'present-now' | 'playlist-entry'

export interface OnAirOutputLook {
  look: OutputLookKind
  source: OutputLookSource
}

function getLiveQueueEntry(state: PresenterSessionState): PresenterQueueEntry | null {
  const queueEntryId = state.live?.queueEntryId

  return queueEntryId
    ? (state.queue.find((entry) => entry.id === queueEntryId) ?? null)
    : null
}

/** `display.outputLook` stays the operator's layout; content looks come from the live item. */
export function resolveOnAirOutputLook(state: PresenterSessionState): OnAirOutputLook {
  const playlistEntry = getLiveQueueEntry(state)

  if (playlistEntry?.outputLookOverride) {
    return { look: playlistEntry.outputLookOverride, source: 'playlist-entry' }
  }

  if (state.live?.mode === 'source-browse' && state.live.outputLook) {
    return { look: state.live.outputLook, source: 'present-now' }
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

/** What Present would put on air; a selection already on air uses the on-air look. */
export function resolveSelectedOutputLook(state: PresenterSessionState): OnAirOutputLook {
  if (state.live?.contentId === state.selectedContentId) {
    return resolveOnAirOutputLook(state)
  }

  const playlistEntry = getActivePlaylistEntry(state)

  if (
    playlistEntry?.outputLookOverride &&
    playlistEntry.contentId === state.selectedContentId
  ) {
    return { look: playlistEntry.outputLookOverride, source: 'playlist-entry' }
  }

  return { look: state.display.outputLook, source: 'operator' }
}

export function getSelectedDisplaySettings(
  state: PresenterSessionState,
): PresenterSessionState['display'] {
  const { look } = resolveSelectedOutputLook(state)

  return look === state.display.outputLook
    ? state.display
    : { ...state.display, outputLook: look }
}

/** The operator's pick wins: it also drops the live item's own look, for that item only. */
export function setOperatorOutputLook(
  state: PresenterSessionState,
  look: OutputLookKind,
): PresenterSessionState {
  const liveQueueEntryId = state.live?.queueEntryId
  const withoutItemLook: PresenterSessionState = {
    ...state,
    live: state.live ? withoutLiveOutputLook(state.live) : null,
    queue: state.queue.map((entry) => {
      if (entry.id !== liveQueueEntryId) {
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

function withoutLiveOutputLook(live: PresenterLivePointer): PresenterLivePointer {
  const next = { ...live }
  delete next.outputLook

  return next
}
